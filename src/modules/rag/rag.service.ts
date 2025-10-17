import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

// Carga de PDF + splitter
import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';

// Pinecone + Vector Store
import { PineconeStore } from '@langchain/pinecone';
import { Pinecone } from '@pinecone-database/pinecone';

// Embeddings (HuggingFace Inference)
import { HuggingFaceInferenceEmbeddings } from '@langchain/community/embeddings/hf';

// Cliente HF para chat
import { HfInference } from '@huggingface/inference';

import { runChunkingBenchmark } from './chunking-benchmark';

type LCDoc = { pageContent: string; metadata: Record<string, any> };

/** Extraigo número de página de distintas variantes de metadata */
function getPageNumber(meta: any): number {
  return (
    meta?.loc?.pageNumber ??
    meta?.page ??
    meta?.pdf?.pageNumber ??
    meta?.pdf?.page ??
    0
  );
}

/** Normalizo source para citas/filtrado */
function getSource(meta: any): string {
  return meta?.source ?? meta?.pdf?.source ?? 'pdf';
}

@Injectable()
export class RagService {
  private readonly logger = new Logger(RagService.name);
  private pinecone: Pinecone;

  constructor(private readonly config: ConfigService) {
    // Inicializo cliente Pinecone (SDK v5)
    this.pinecone = new Pinecone({
      apiKey: this.config.get<string>('pinecone.api_key')!,
      // environment: this.config.get<string>('PINECONE_ENV')!, // si tu tenant lo requiere
    });
  }

  // === === === Helpers internos === === ===

  /** Index de Pinecone (me aseguro de crearlo si no existe) */
  private async getIndex() {
    await this.ensureIndexExists();
    const indexName = this.config.get<string>('pinecone.index')!;
    const anyClient = this.pinecone as any;
    return typeof anyClient.Index === 'function'
      ? anyClient.Index(indexName)
      : anyClient.index(indexName);
  }

  /** Embeddings: uso HF Inference (modelo MiniLM-L6-v2, 384 dims) */
  private getEmbeddings() {
    const apiKey = this.config.get<string>('huggingface.api_key');
    if (!apiKey) throw new Error('Falta HUGGINGFACE_API_KEY en .env');
    return new HuggingFaceInferenceEmbeddings({
      apiKey,
      model: 'sentence-transformers/all-MiniLM-L6-v2',
    });
  }

  /** Cliente HF para chat (evito text-generation para que no falle con nscale) */
  private getHFClient(): HfInference {
    const apiKey = this.config.get<string>('huggingface.api_key');
    if (!apiKey) throw new Error('Falta huggingface.api_key en config');
    return new HfInference(apiKey);
  }

  /** Chat directo contra Qwen Instruct vía chatCompletion */
  private async chatWithQwen(
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  ) {
    const hf = this.getHFClient();
    const res = await hf.chatCompletion({
      model: 'Qwen/Qwen3-4B-Instruct-2507',
      messages,
      parameters: {
        max_new_tokens: 512,
      },
    });

    // Respuesta depende de la versión de SDK; cubro ambas
    if (typeof res === 'string') return res;
    const anyRes = res as any;
    return (
      anyRes.choices?.[0]?.message?.content ??
      anyRes.generated_text ??
      JSON.stringify(anyRes)
    );
  }

  /** Creo índice si hace falta (dim=384 por MiniLM-L6-v2) */
  private async ensureIndexExists() {
    const indexName = this.config.get<string>('pinecone.index')!;
    const dimension = 384;

    const existing = await this.pinecone.listIndexes();
    const names = existing.indexes.map((i: any) => i.name ?? i);
    if (names.includes(indexName)) return;

    this.logger.log(`📦 Creando índice Pinecone "${indexName}"...`);
    await this.pinecone.createIndex({
      name: indexName,
      dimension,
      metric: 'cosine',
      spec: {
        serverless: { cloud: 'aws', region: 'us-east-1' },
      },
    });

    // Espero a que quede ready (loop corto)
    this.logger.log('⏳ Esperando a que el índice esté listo...');
    for (let i = 0; i < 10; i++) {
      const desc = await (this.pinecone as any).describeIndex(indexName);
      if (desc.status?.ready) {
        this.logger.log(`✅ Índice "${indexName}" listo.`);
        return;
      }
      await new Promise((r) => setTimeout(r, 3000));
    }
    this.logger.warn(`⚠️ El índice "${indexName}" aún no reporta ready.`);
  }

  // === === === API usada por el controller === === ===

  /**
   * Cargo PDF y muestro un preview en logs (páginas + primeros 200 chars)
   */
  public async loadPdfAndPreview(filePath: string): Promise<LCDoc[]> {
    const loader = new PDFLoader(filePath, { splitPages: true });
    const docs = (await loader.load()) as unknown as LCDoc[];
    this.logger.log(`Cantidad de documentos cargados: ${docs.length}`);
    if (docs.length > 0) {
      const content = docs[0].pageContent || '';
      this.logger.log(`Primeros 200 caracteres: ${content.slice(0, 200)}`);
    }
    return docs;
  }

  /**
   * Limpieza liviana del texto (espacios/line breaks redundantes)
   */
  public preprocess(docs: LCDoc[]): LCDoc[] {
    return docs.map((d) => ({
      ...d,
      pageContent: d.pageContent
        .replace(/\s+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]{2,}/g, ' ')
        .trim(),
    }));
  }

  /**
   * Ingesta completa desde un PDF en disco:
   *  - load + preprocess
   *  - split EXACTO 500/50 (letra)
   *  - upsert a Pinecone con embeddings HF
   */
  public async ingestPdf(filePath: string, namespace = 'default') {
    // 1) Cargo y limpio el PDF
    const raw = await this.loadPdfAndPreview(filePath);
    const cleaned = this.preprocess(raw);
    const results = await runChunkingBenchmark(cleaned);// imprime métricas y ejemplo de medianos
    const summary = Object.fromEntries(
      Object.entries(results).map(([k, v]) => [k, { chunk_count: v.chunk_count, avg_chunk_size: v.avg_chunk_size }])
    );

    // 2) Split EXACTO 500/50 (tal cual pide la consigna)
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 500,
      chunkOverlap: 50,
      separators: ['\n\n', '\n', ' ', ''],
    });
    const chunks = (await splitter.splitDocuments(cleaned as any)) as unknown as LCDoc[];

    // 3) Enriquezco metadata mínima útil
    const enriched = chunks.map((d: any) => {
      const page = getPageNumber(d.metadata);
      return {
        ...d,
        metadata: {
          ...d.metadata,
          page,
          source: getSource(d.metadata),
          lang: d.metadata?.lang ?? 'es',
        },
      };
    });

    // 4) Upsert a Pinecone (PineconeStore.fromDocuments)
    const index = await this.getIndex();
    const embeddings = this.getEmbeddings();
    await PineconeStore.fromDocuments(enriched as any, embeddings, {
      pineconeIndex: index,
      namespace,
    });

    return {
      pages: raw.length,
      chunks: enriched.length,
      chunking_summary: summary,
    };
  }

  /**
   * Comparativa con/si contexto:
   *  - asRetriever(k) desde el índice existente
   *  - armo formatted_prompt con los top-k chunks
   *  - llamo a Qwen con y sin contexto
   */
  public async compareContextVsNoContext(
    question: string,
    namespace = 'default',
    k = 3,
  ) {
    // Abro índice existente
    const index = await this.getIndex();
    const embeddings = this.getEmbeddings();

    const vectorStore = await PineconeStore.fromExistingIndex(embeddings, {
      pineconeIndex: index,
      namespace,
    });

    // Recupero top-k con asRetriever, como requiere la consigna
    const retriever = vectorStore.asRetriever(k);
    const topDocs = await retriever.getRelevantDocuments(question);

    // Contexto + prompt formateado
    const contexto = topDocs.map((d) => d.pageContent).join('\n---\n');
    const systemMsg =
      'Eres un asistente experto. Responde en español usando exclusivamente el contexto. Si falta información, indícalo.';
    const formatted_prompt = `Pregunta: ${question}\n\nContexto:\n${contexto}`;

    // Con contexto
    const withContext = await this.chatWithQwen([
      { role: 'system', content: systemMsg },
      { role: 'user', content: formatted_prompt },
    ]);

    // Sin contexto
    const withoutContext = await this.chatWithQwen([
      { role: 'system', content: 'Eres un asistente experto. Responde en español.' },
      { role: 'user', content: question },
    ]);

    // Devuelvo también snippets y metadata para inspección
    return {
      question,
      withContext,
      withoutContext,
      retrieved: topDocs.map((d, i) => ({
        i: i + 1,
        snippet: d.pageContent.slice(0, 300),
        metadata: d.metadata,
      })),
    };
  }
}
