import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';

export type LCDoc = { pageContent: string; metadata: Record<string, any> };

type StrategyConfig = {
  name: string;
  chunkSize: number;
  overlap: number; // caracteres
  separators?: string[];
};

type ChunkingMetrics = {
  chunk_count: number;
  avg_chunk_size: number;
  chunks: LCDoc[];
};

export type ChunkingResults = Record<string, ChunkingMetrics>;

/**
 * Estrategias de chunking según lo pedido:
 * - Pequeños: 200-300 -> uso 250, overlap ≈15% (38)
 * - Medianos: 500-800 -> uso 600, overlap ≈15% (90)
 * - Grandes: 1000+     -> uso 1200, overlap ≈15% (180)
 *
 * Nota: uso 15% como valor “óptimo” dentro del rango 10–20%.
 */
const STRATEGIES: Record<string, StrategyConfig> = {
  small:   { name: 'chunks_pequeños', chunkSize: 250,  overlap: Math.round(250 * 0.15),  separators: ['\n\n', '\n', ' ', ''] },
  medium:  { name: 'chunks_medianos', chunkSize: 600,  overlap: Math.round(600 * 0.15),  separators: ['\n\n', '\n', ' ', ''] },
  large:   { name: 'chunks_grandes',  chunkSize: 1200, overlap: Math.round(1200 * 0.15), separators: ['\n\n', '\n', ' ', ''] },
};

/**
 * Corre el benchmark de chunking sobre una colección de documentos preprocesados.
 * - Aplica split_documents() por estrategia
 * - Calcula métricas y las guarda en chunking_results
 * - Imprime nombre de estrategia, #chunks y tamaño promedio
 * - Muestra ejemplo de salida para “medianos” (primeros 2 chunks, 150 caracteres)
 */
export async function runChunkingBenchmark(processed_chunks: LCDoc[]): Promise<ChunkingResults> {
  const chunking_results: ChunkingResults = {};

  for (const key of Object.keys(STRATEGIES)) {
    const { name, chunkSize, overlap, separators } = STRATEGIES[key];

    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize,
      chunkOverlap: overlap,
      separators, // priorizo cortes en párrafos/líneas/espacios
    });

    // LangChain usa "splitDocuments" (alias "split_documents" en algunos textos)
    const chunks = (await splitter.splitDocuments(processed_chunks as any)) as LCDoc[];

    const sizes = chunks.map(c => c.pageContent?.length ?? 0);
    const avg = sizes.length ? Math.round(sizes.reduce((a, b) => a + b, 0) / sizes.length) : 0;

    chunking_results[name] = {
      chunk_count: chunks.length,
      avg_chunk_size: avg,
      chunks,
    };

    // Imprimo métricas por estrategia
    // Ej: [chunks_medianos] total=123 | avg=587 chars | cfg(size=600, overlap=90)
    console.log(
      `[${name}] total=${chunks.length} | avg=${avg} chars | cfg(size=${chunkSize}, overlap=${overlap})`,
    );
  }

  // Ejemplo de salida para “chunks_medianos”: 2 primeros chunks + 150 chars
  const medium = chunking_results['chunks_medianos'];
  if (medium && medium.chunks.length > 0) {
    const sampleCount = Math.min(2, medium.chunks.length);
    console.log('\n=== Ejemplo (chunks_medianos) — primeros 2 chunks (150 chars) ===');
    for (let i = 0; i < sampleCount; i++) {
      const snippet = medium.chunks[i].pageContent.slice(0, 150).replace(/\s+/g, ' ');
      console.log(`Chunk #${i + 1} (${medium.chunks[i].pageContent.length} chars):`);
      console.log(snippet);
      console.log('---');
    }
  }

  return chunking_results;
}