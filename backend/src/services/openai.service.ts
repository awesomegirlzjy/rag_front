import OpenAI from 'openai';
import { config } from '../config/env';

export class OpenAIService {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({
      apiKey: config.openai.apiKey,
    });
  }

  /**
   * 生成文本嵌入向量
   */
  async createEmbedding(text: string): Promise<number[]> {
    try {
      const response = await this.client.embeddings.create({
        model: config.openai.embeddingModel,
        input: text,
      });
      return response.data[0].embedding;
    } catch (error) {
      console.error('Error creating embedding:', error);
      throw error;
    }
  }

  /**
   * 批量生成文本嵌入向量
   */
  async createEmbeddings(texts: string[]): Promise<number[][]> {
    try {
      const response = await this.client.embeddings.create({
        model: config.openai.embeddingModel,
        input: texts,
      });
      return response.data.map(item => item.embedding);
    } catch (error) {
      console.error('Error creating embeddings:', error);
      throw error;
    }
  }

  /**
   * 使用GPT生成回答
   */
  async generateAnswer(
    query: string,
    context: string[],
    systemPrompt?: string
  ): Promise<string> {
    try {
      const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
        {
          role: 'system',
          content: systemPrompt || 'You are a helpful assistant that answers questions based on the provided context.',
        },
        {
          role: 'user',
          content: `Context:\n${context.join('\n\n')}\n\nQuestion: ${query}\n\nAnswer:`,
        },
      ];

      const response = await this.client.chat.completions.create({
        model: config.openai.chatModel,
        messages,
        temperature: 0.7,
        max_tokens: 1000,
      });

      return response.choices[0]?.message?.content || '';
    } catch (error) {
      console.error('Error generating answer:', error);
      throw error;
    }
  }

  /**
   * 意图识别
   */
  async identifyIntent(query: string): Promise<{
    intent: string;
    confidence: number;
    entities?: string[];
    keywords?: string[];
  }> {
    try {
      const prompt = `Analyze the following query and identify its intent. Return a JSON object with:
- intent: one of "question", "search", "summary", "analysis", "comparison", "other"
- confidence: a number between 0 and 1
- entities: array of important entities mentioned
- keywords: array of key terms

Query: "${query}"

Return only valid JSON:`;

      const response = await this.client.chat.completions.create({
        model: config.openai.chatModel,
        messages: [
          {
            role: 'system',
            content: 'You are an expert at analyzing user queries and identifying their intent. Always return valid JSON.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3,
        response_format: { type: 'json_object' },
      });

      const result = JSON.parse(response.choices[0]?.message?.content || '{}');
      return {
        intent: result.intent || 'other',
        confidence: result.confidence || 0.5,
        entities: result.entities || [],
        keywords: result.keywords || [],
      };
    } catch (error) {
      console.error('Error identifying intent:', error);
      return {
        intent: 'other',
        confidence: 0.5,
        entities: [],
        keywords: [],
      };
    }
  }

  /**
   * 重排序结果
   */
  async rerankResults(
    query: string,
    documents: Array<{ id: string; content: string; score: number }>,
    topK: number = 10
  ): Promise<Array<{ id: string; content: string; score: number }>> {
    // 使用GPT对结果进行重排序
    try {
      const prompt = `Given a query and a list of documents, rank them by relevance to the query.
Return a JSON array of document IDs in order of relevance (most relevant first).

Query: "${query}"

Documents:
${documents.map((doc, idx) => `${idx + 1}. [ID: ${doc.id}] ${doc.content.substring(0, 200)}...`).join('\n')}

Return only a JSON array of IDs:`;

      const response = await this.client.chat.completions.create({
        model: config.openai.chatModel,
        messages: [
          {
            role: 'system',
            content: 'You are an expert at ranking documents by relevance. Always return valid JSON.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.1,
        response_format: { type: 'json_object' },
      });

      const result = JSON.parse(response.choices[0]?.message?.content || '{}');
      const rankedIds = result.ranked_ids || result.ids || [];

      // 重新组织结果
      const rankedDocs = rankedIds
        .map((id: string) => documents.find(doc => doc.id === id))
        .filter((doc: any) => doc !== undefined)
        .slice(0, topK);

      return rankedDocs.length > 0
        ? rankedDocs
        : documents.slice(0, topK).sort((a, b) => b.score - a.score);
    } catch (error) {
      console.error('Error reranking results:', error);
      // 如果重排序失败，返回按原始分数排序的结果
      return documents.slice(0, topK).sort((a, b) => b.score - a.score);
    }
  }
}

export const openAIService = new OpenAIService();

