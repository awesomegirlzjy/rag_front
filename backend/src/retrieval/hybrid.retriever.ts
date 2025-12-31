import { semanticSearch } from './semantic.search';
import { keywordSearch } from './keyword.search';
import { RetrievalResult, QueryRequest } from '../types';
import { vectorService } from '../services/vector.service';
import { openAIService } from '../services/openai.service';

export class HybridRetriever {
  /**
   * 混合检索：结合语义搜索和关键词搜索
   */
  async retrieve(
    query: string,
    options: QueryRequest = {}
  ): Promise<RetrievalResult[]> {
    const { topK = 10, filters } = options;

    try {
      // 1. 并行执行语义搜索和关键词搜索
      const [semanticResults, keywordResults] = await Promise.all([
        this.semanticSearch(query, topK * 2, filters), // 获取更多结果用于融合
        this.keywordSearch(query, topK * 2, filters),
      ]);

      // 2. 融合结果
      return this.mergeResults(semanticResults, keywordResults, topK);
    } catch (error) {
      console.error('Error in hybrid retrieval:', error);
      // 如果混合检索失败，回退到语义搜索
      return semanticSearch.search(query, topK, filters);
    }
  }

  /**
   * 语义搜索
   */
  private async semanticSearch(
    query: string,
    topK: number,
    filters?: Record<string, any>
  ): Promise<RetrievalResult[]> {
    return semanticSearch.search(query, topK, filters);
  }

  /**
   * 关键词搜索
   */
  private async keywordSearch(
    query: string,
    topK: number,
    filters?: Record<string, any>
  ): Promise<RetrievalResult[]> {
    // 获取所有文档块（简化实现，实际应该使用倒排索引）
    // 这里我们使用向量数据库获取所有文档，然后进行关键词搜索
    // 在生产环境中应该使用专门的全文搜索引擎
    try {
      // 使用一个通用查询向量获取所有相关文档
      const queryVector = await openAIService.createEmbedding(query);
      const allResults = await vectorService.search(queryVector, topK * 3, filters);
      
      const chunks = allResults.map(result => ({
        id: result.id as string,
        documentId: result.payload.documentId,
        content: result.payload.content,
        metadata: result.payload.metadata,
      }));

      const keywordResults = keywordSearch.search(query, chunks, topK);
      
      return keywordResults.map(result => ({
        chunk: result.chunk,
        score: result.score,
        source: result.chunk.metadata?.source || 'unknown',
        metadata: result.chunk.metadata,
      }));
    } catch (error) {
      console.error('Error in keyword search:', error);
      return [];
    }
  }

  /**
   * 融合语义和关键词搜索结果
   */
  private mergeResults(
    semanticResults: RetrievalResult[],
    keywordResults: RetrievalResult[],
    topK: number
  ): RetrievalResult[] {
    const resultMap = new Map<string, RetrievalResult>();

    // 归一化分数到 [0, 1] 范围
    const normalizeScores = (results: RetrievalResult[]) => {
      if (results.length === 0) return results;
      const maxScore = Math.max(...results.map(r => r.score));
      if (maxScore === 0) return results;
      return results.map(r => ({ ...r, score: r.score / maxScore }));
    };

    const normalizedSemantic = normalizeScores(semanticResults);
    const normalizedKeyword = normalizeScores(keywordResults);

    // 融合语义搜索结果（权重 0.7）
    for (const result of normalizedSemantic) {
      const existing = resultMap.get(result.chunk.id);
      if (existing) {
        existing.score = Math.max(existing.score, result.score * 0.7);
      } else {
        resultMap.set(result.chunk.id, {
          ...result,
          score: result.score * 0.7,
        });
      }
    }

    // 融合关键词搜索结果（权重 0.3）
    for (const result of normalizedKeyword) {
      const existing = resultMap.get(result.chunk.id);
      if (existing) {
        existing.score += result.score * 0.3;
      } else {
        resultMap.set(result.chunk.id, {
          ...result,
          score: result.score * 0.3,
        });
      }
    }

    // 按融合后的分数排序并返回topK
    return Array.from(resultMap.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }
}

export const hybridRetriever = new HybridRetriever();

