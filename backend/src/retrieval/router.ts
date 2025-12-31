import { QueryRequest, QueryIntent } from '../types';
import { semanticSearch } from './semantic.search';
import { hybridRetriever } from './hybrid.retriever';
import { openAIService } from '../services/openai.service';

export interface RoutingStrategy {
  selectRetriever(
    query: string,
    intent: QueryIntent,
    options: QueryRequest
  ): Promise<any[]>;
}

/**
 * 基于意图的路由策略
 */
export class IntentBasedRouter implements RoutingStrategy {
  async selectRetriever(
    query: string,
    intent: QueryIntent,
    options: QueryRequest
  ): Promise<any[]> {
    const { intent: intentType, confidence } = intent;

    // 根据意图选择检索策略
    switch (intentType) {
      case 'question':
        // 问题类查询：使用混合检索，更注重语义
        return hybridRetriever.retrieve(query, {
          ...options,
          useHybrid: true,
        });

      case 'search':
        // 搜索类查询：使用混合检索，平衡语义和关键词
        return hybridRetriever.retrieve(query, {
          ...options,
          useHybrid: true,
        });

      case 'summary':
      case 'analysis':
        // 摘要和分析：使用语义搜索，获取更多上下文
        return semanticSearch.search(query, (options.topK || 10) * 2, options.filters);

      case 'comparison':
        // 比较类查询：使用混合检索
        return hybridRetriever.retrieve(query, {
          ...options,
          useHybrid: true,
        });

      default:
        // 默认使用混合检索
        return hybridRetriever.retrieve(query, options);
    }
  }
}

/**
 * 动态规划路由：根据查询复杂度选择策略
 */
export class DynamicRouter implements RoutingStrategy {
  private intentRouter: IntentBasedRouter;

  constructor() {
    this.intentRouter = new IntentBasedRouter();
  }

  async selectRetriever(
    query: string,
    intent: QueryIntent,
    options: QueryRequest
  ): Promise<any[]> {
    // 1. 分析查询复杂度
    const complexity = this.analyzeComplexity(query, intent);

    // 2. 根据复杂度调整参数
    const adjustedOptions: QueryRequest = {
      ...options,
      topK: complexity === 'high' ? (options.topK || 10) * 2 : options.topK,
      useRerank: complexity === 'high',
      useHybrid: true,
    };

    // 3. 使用意图路由选择检索器
    return this.intentRouter.selectRetriever(query, intent, adjustedOptions);
  }

  /**
   * 分析查询复杂度
   */
  private analyzeComplexity(
    query: string,
    intent: QueryIntent
  ): 'low' | 'medium' | 'high' {
    const queryLength = query.length;
    const keywordCount = intent.keywords?.length || 0;
    const entityCount = intent.entities?.length || 0;

    let score = 0;
    score += queryLength > 50 ? 2 : queryLength > 20 ? 1 : 0;
    score += keywordCount > 3 ? 2 : keywordCount > 1 ? 1 : 0;
    score += entityCount > 2 ? 2 : entityCount > 0 ? 1 : 0;

    if (score >= 5) return 'high';
    if (score >= 2) return 'medium';
    return 'low';
  }
}

export const dynamicRouter = new DynamicRouter();

