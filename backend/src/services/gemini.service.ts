import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config/env';

export class GeminiService {
  private client: GoogleGenerativeAI;
  private chatModelName: string;
  private embeddingModelName: string;

  constructor() {
    if (!config.gemini.apiKey) {
      console.warn('GEMINI_API_KEY is not set. GeminiService will not work without it.');
    }
    this.client = new GoogleGenerativeAI(config.gemini.apiKey);
    this.chatModelName = config.gemini.chatModel;
    this.embeddingModelName = config.gemini.embeddingModel;
  }

  private getChatModel() {
    return this.client.getGenerativeModel({ model: this.chatModelName });
  }

  private getEmbeddingModel() {
    return this.client.getGenerativeModel({ model: this.embeddingModelName });
  }

  /**
   * 生成单条文本嵌入向量
   */
  async createEmbedding(text: string): Promise<number[]> {
    try {
      const model = this.getEmbeddingModel();
      const result = await model.embedContent({
        model: this.embeddingModelName,
        content: text,
      });
      return result.embedding?.values || [];
    } catch (error) {
      console.error('Gemini: error creating embedding', error);
      throw error;
    }
  }

  /**
   * 批量生成文本嵌入向量
   */
  async createEmbeddings(texts: string[]): Promise<number[][]> {
    return Promise.all(texts.map((text) => this.createEmbedding(text)));
  }

  /**
   * 使用Gemini生成回答
   */
  async generateAnswer(
    query: string,
    context: string[],
    systemPrompt?: string
  ): Promise<string> {
    try {
      const model = this.getChatModel();
      const system = systemPrompt || 'You are a helpful assistant that answers questions based on the provided context.';
      const userContent = `Context:\n${context.join('\n\n')}\n\nQuestion: ${query}\n\nAnswer:`;

      const response = await model.generateContent({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${system}\n\n${userContent}` }],
          },
        ],
      });

      return response.response.text() || '';
    } catch (error) {
      console.error('Gemini: error generating answer', error);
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
      const model = this.getChatModel();
      const prompt = `Analyze the following query and identify its intent. Return a JSON object with:
- intent: one of "question", "search", "summary", "analysis", "comparison", "other"
- confidence: a number between 0 and 1
- entities: array of important entities mentioned
- keywords: array of key terms

Query: "${query}"

Return only valid JSON.`;

      const response = await model.generateContent({
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }],
          },
        ],
      });

      const text = response.response.text();
      const result = JSON.parse(text || '{}');
      return {
        intent: result.intent || 'other',
        confidence: result.confidence || 0.5,
        entities: result.entities || [],
        keywords: result.keywords || [],
      };
    } catch (error) {
      console.error('Gemini: error identifying intent', error);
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
    if (documents.length === 0) return [];

    try {
      const model = this.getChatModel();
      const prompt = `Given a query and a list of documents, rank them by relevance to the query.
Return a JSON array of document IDs in order of relevance (most relevant first).

Query: "${query}"

Documents:
${documents.map((doc, idx) => `${idx + 1}. [ID: ${doc.id}] ${doc.content.substring(0, 200)}...`).join('\n')}

Return only a JSON array of IDs.`;

      const response = await model.generateContent({
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }],
          },
        ],
      });

      const text = response.response.text();
      const parsed = JSON.parse(text || '[]');
      const rankedIds: string[] = parsed.ranked_ids || parsed.ids || parsed || [];

      const rankedDocs = rankedIds
        .map((id: string) => documents.find((doc) => doc.id === id))
        .filter((doc): doc is { id: string; content: string; score: number } => !!doc)
        .slice(0, topK);

      return rankedDocs.length > 0
        ? rankedDocs
        : documents.slice(0, topK).sort((a, b) => b.score - a.score);
    } catch (error) {
      console.error('Gemini: error reranking results', error);
      return documents.slice(0, topK).sort((a, b) => b.score - a.score);
    }
  }
}

export const geminiService = new GeminiService();


