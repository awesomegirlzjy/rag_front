import { RetrievalResult } from '../types';
import { openAIService } from '../services/openai.service';

export class Reranker {
  /**
   * 重排序检索结果
   */
  async rerank(
    query: string,
    results: RetrievalResult[],
    topK: number = 10
  ): Promise<RetrievalResult[]> {
    if (results.length === 0) return results;
    if (results.length <= topK) return results;

    try {
      // 使用OpenAI进行重排序
      const reranked = await openAIService.rerankResults(
        query,
        results.map(r => ({
          id: r.chunk.id,
          content: r.chunk.content,
          score: r.score,
        })),
        topK
      );

      // 重建结果对象
      const rerankedMap = new Map(
        reranked.map(r => [r.id, r])
      );

      return results
        .filter(r => rerankedMap.has(r.chunk.id))
        .map(r => {
          const rerankedItem = rerankedMap.get(r.chunk.id);
          return {
            ...r,
            score: rerankedItem?.score || r.score,
          };
        });
    } catch (error) {
      console.error('Error reranking results:', error);
      // 如果重排序失败，返回按原始分数排序的结果
      return results
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);
    }
  }

  /**
   * 基于交叉编码器的重排序（简化实现）
   */
  async rerankWithCrossEncoder(
    query: string,
    results: RetrievalResult[],
    topK: number = 10
  ): Promise<RetrievalResult[]> {
    // 这里可以使用本地的交叉编码器模型
    // 为了简化，我们使用OpenAI的重排序
    return this.rerank(query, results, topK);
  }
}

export const reranker = new Reranker();

