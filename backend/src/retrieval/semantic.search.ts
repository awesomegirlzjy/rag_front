import { vectorService } from '../services/vector.service';
import { openAIService } from '../services/openai.service';
import { DocumentChunk, RetrievalResult } from '../types';

export class SemanticSearch {
  /**
   * 语义搜索
   */
  async search(
    query: string,
    topK: number = 10,
    filters?: Record<string, any>
  ): Promise<RetrievalResult[]> {
    try {
      // 1. 将查询转换为向量
      const queryVector = await openAIService.createEmbedding(query);

      // 2. 在向量数据库中搜索
      const results = await vectorService.search(queryVector, topK, filters);

      // 3. 转换为 RetrievalResult 格式
      return results.map((result) => ({
        chunk: {
          id: result.id,
          documentId: result.payload.documentId,
          content: result.payload.content,
          metadata: result.payload.metadata,
        },
        score: result.score,
        source: result.payload.metadata?.source || 'unknown',
        metadata: result.payload.metadata,
      }));
    } catch (error) {
      console.error('Error in semantic search:', error);
      throw error;
    }
  }
}

export const semanticSearch = new SemanticSearch();

