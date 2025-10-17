import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PineconeService } from './pinecone.service';
import { RagService } from './rag.service';
import { RagController } from './rag.controller';


@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  providers: [PineconeService, RagService],
  controllers: [RagController],
  exports: [RagService],
})
export class RagModule {}