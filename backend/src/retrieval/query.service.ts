import { QueryRequest, QueryResponse, QueryIntent, RetrievalResult } from '../types';
import { openAIService } from '../services/openai.service';
import { dynamicRouter } from './router';
import { reranker } from './reranker';

export class QueryService {
  /**
   * 执行RAG查询
   */
  async query(request: QueryRequest): Promise<QueryResponse> {
    const startTime = Date.now();
    const { query, topK = 10, useRerank = true, useHybrid = true } = request;

    try {
      // 1. 意图识别
      const intent = await openAIService.identifyIntent(query);

      // 2. 动态路由选择检索策略
      let results: RetrievalResult[];
      if (useHybrid) {
        results = await dynamicRouter.selectRetriever(query, intent, request);
      } else {
        // 使用语义搜索
        const semanticSearch = (await import('./semantic.search')).semanticSearch;
        results = await semanticSearch.search(query, topK, request.filters);
      }

      // 3. 重排序（如果需要）
      if (useRerank && results.length > 0) {
        results = await reranker.rerank(query, results, topK);
      }

      // 4. 生成回答
      const context = results.map(r => r.chunk.content);
      const answer = await openAIService.generateAnswer(query, context);

      const processingTime = Date.now() - startTime;

      return {
        answer,
        sources: results,
        intent,
        processingTime,
        metadata: {
          topK: results.length,
          reranked: useRerank,
          hybrid: useHybrid,
        },
      };
    } catch (error) {
      console.error('Error in query service:', error);
      throw error;
    }
  }

  /**
   * 仅识别意图
   */
  async identifyIntent(query: string): Promise<QueryIntent> {
    const result = await openAIService.identifyIntent(query);
    return {
      intent: result.intent as QueryIntent['intent'],
      confidence: result.confidence,
      entities: result.entities,
      keywords: result.keywords,
    };
  }
}

export const queryService = new QueryService();

