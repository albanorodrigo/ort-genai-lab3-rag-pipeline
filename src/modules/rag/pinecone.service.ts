import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pinecone } from '@pinecone-database/pinecone';

@Injectable()
export class PineconeService {
  private client: Pinecone;

  constructor(private readonly config: ConfigService) {
    this.client = new Pinecone({
      apiKey: this.config.get<string>('PINECONE_API_KEY')!,
      // En v5 no siempre necesitas environment aquí; si lo requiriera tu key, agrégalo:
      // environment: this.config.get<string>('PINECONE_ENV')!,
    });
  }

  getIndex() {
    const indexName = this.config.get<string>('PINECONE_INDEX')!;
    // Compat: algunos SDKs exponen Index() (mayúscula) y otros index()
    const anyClient = this.client as any;
    return typeof anyClient.Index === 'function'
      ? anyClient.Index(indexName)
      : anyClient.index(indexName);
  }
}
