import { LoadedDocument } from '../data/loaders/base.loader';
import { DocumentChunk } from '../types';
import { ChunkingStrategy } from './chunking.strategy';
import { vectorService } from '../services/vector.service';
import { openAIService } from '../services/openai.service';

export interface IndexingOptions {
  chunkSize?: number;
  chunkOverlap?: number;
  strategy?: 'size' | 'sentence' | 'smart';
}

export class IndexingService {
  /**
   * 索引文档（切片 + 向量化 + 存储）
   */
  async indexDocument(
    document: LoadedDocument,
    options: IndexingOptions = {}
  ): Promise<DocumentChunk[]> {
    try {
      // 1. 切片
      const chunks = this.chunkDocument(document, options);

      // 2. 向量化并存储
      await vectorService.addChunks(chunks);

      return chunks;
    } catch (error) {
      console.error('Error indexing document:', error);
      throw error;
    }
  }

  /**
   * 批量索引文档
   */
  async indexDocuments(
    documents: LoadedDocument[],
    options: IndexingOptions = {}
  ): Promise<DocumentChunk[]> {
    const allChunks: DocumentChunk[] = [];

    for (const document of documents) {
      try {
        const chunks = await this.indexDocument(document, options);
        allChunks.push(...chunks);
      } catch (error) {
        console.error(`Error indexing document ${document.id}:`, error);
      }
    }
    console.log('========= allChunks', allChunks);

    return allChunks;
  }

  /**
   * 切片文档
   */
  private chunkDocument(
    document: LoadedDocument,
    options: IndexingOptions
  ): DocumentChunk[] {
    const {
      chunkSize = 1000,
      chunkOverlap = 200,
      strategy = 'smart',
    } = options;

    const chunkingOptions = {
      chunkSize,
      chunkOverlap,
    };

    switch (strategy) {
      case 'size':
        return ChunkingStrategy.chunkBySize(document, chunkingOptions);
      case 'sentence':
        return ChunkingStrategy.chunkBySentence(document, chunkingOptions);
      case 'smart':
      default:
        return ChunkingStrategy.smartChunk(document, chunkingOptions);
    }
  }

  /**
   * 删除文档索引
   */
  async deleteDocumentIndex(documentId: string): Promise<void> {
    await vectorService.deleteDocumentChunks(documentId);
  }

  /**
   * 获取索引统计
   */
  async getIndexStats(): Promise<{
    totalDocuments: number;
    totalChunks: number;
    vectorDimensions: number;
  }> {
    const stats = await vectorService.getStats();
    // 从数据源获取文档数量
    const { dataSourceStore } = await import('../models/data-source.model');
    const sources = await dataSourceStore.findAll();
    const totalDocuments = sources.filter(s => s.status === 'completed').length;
    
    return {
      totalDocuments,
      totalChunks: stats.totalPoints,
      vectorDimensions: stats.vectorSize,
    };
  }
}

export const indexingService = new IndexingService();

