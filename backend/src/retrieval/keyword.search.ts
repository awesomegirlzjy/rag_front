import { DocumentChunk } from '../types';

/**
 * 简单的关键词搜索实现
 * 在生产环境中可以使用 Elasticsearch 或 Meilisearch
 */
export class KeywordSearch {
  /**
   * 关键词搜索
   */
  search(
    query: string,
    chunks: DocumentChunk[],
    topK: number = 10
  ): Array<{ chunk: DocumentChunk; score: number }> {
    const queryTerms = this.tokenize(query.toLowerCase());
    const results: Array<{ chunk: DocumentChunk; score: number }> = [];

    for (const chunk of chunks) {
      const content = chunk.content.toLowerCase();
      let score = 0;

      // 计算TF-IDF风格的分数
      for (const term of queryTerms) {
        const termCount = (content.match(new RegExp(term, 'g')) || []).length;
        if (termCount > 0) {
          // 简单的TF分数
          score += termCount / content.split(/\s+/).length;
        }
      }

      // 完全匹配加分
      if (content.includes(query.toLowerCase())) {
        score += 0.5;
      }

      if (score > 0) {
        results.push({ chunk, score });
      }
    }

    // 按分数排序并返回topK
    return results
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  /**
   * 分词
   */
  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .split(/\s+/)
      .filter(term => term.length > 2);
  }
}

export const keywordSearch = new KeywordSearch();

