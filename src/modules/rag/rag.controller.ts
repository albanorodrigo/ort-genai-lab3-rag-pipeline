import {
  Controller,
  Post,
  Body,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { RagService } from './rag.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import * as fs from 'fs';

@Controller('rag')
export class RagController {
  constructor(private readonly rag: RagService) {}

  /**
   * Ingesta:
   *  - Subo un PDF, lo proceso EXACTAMENTE con split 500/50 (como pide la letra)
   *  - Embeddings HuggingFace Inference
   *  - Upsert a Pinecone (PineconeStore.fromDocuments)
   *  - Devuelvo métricas básicas (páginas/chunks)
   */
  @Post('ingest')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './tmp',
        filename: (_req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `pdf-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (_req, file, cb) => {
        if (!file.originalname.toLowerCase().endsWith('.pdf')) {
          return cb(new Error('Solo se permiten archivos PDF'), false);
        }
        cb(null, true);
      },
    }),
  )
  async ingest(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { namespace?: string },
  ) {
    if (!file) return { ok: false, error: 'Debe enviar un PDF en "file"' };
    const filePath = file.path;
    const namespace = body.namespace ?? 'default';

    try {
      // Centralizo toda la lógica de ingesta en el servicio para no tocar privados.
      const res = await this.rag.ingestPdf(filePath, namespace);
      return { ok: true, file: file.originalname, namespace, ...res };
    } catch (err: any) {
      return { ok: false, error: err?.message ?? String(err) };
    } finally {
      // Siempre borro el tmp
      try {
        fs.unlinkSync(filePath);
      } catch {}
    }
  }

  /**
   * Query:
   *  - Recupero k=3 con asRetriever
   *  - Invoco el chat_model (Qwen) con formatted_prompt (incluye contexto) y guardo respuesta
   *  - También invoco SIN contexto para comparar
   *  - Devuelvo pregunta, respuestas y snippets recuperados
   */
  @Post('query')
  async query(@Body() body: { q: string; namespace?: string; k?: number }) {
    if (!body.q) return { ok: false, error: 'Debe enviar { q: "pregunta" }' };
    const ns = body.namespace ?? 'default';
    const k = body.k ?? 3;

    const result = await this.rag.compareContextVsNoContext(body.q, ns, k);

    return {
      ok: true,
      namespace: ns,
      k,
      ...result,
    };
  }
}
