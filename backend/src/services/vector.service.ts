import { QdrantClient } from '@qdrant/js-client-rest';
import { config } from '../config/env';
import { openAIService } from './openai.service';
import { DocumentChunk } from '../types';

export class VectorService {
  private client: QdrantClient;
  private collectionName: string;
  private vectorSize: number = 1536; // text-embedding-3-small 的维度

  constructor() {
    this.client = new QdrantClient({
      url: config.qdrant.url,
      apiKey: config.qdrant.apiKey || undefined,
    });
    this.collectionName = config.qdrant.collectionName;
    this.initializeCollection();
  }

  /**
   * 初始化向量数据库集合
   */
  private async initializeCollection() {
    try {
      const collections = await this.client.getCollections();
      const exists = collections.collections.some(
        (col) => col.name === this.collectionName
      );

      if (!exists) {
        await this.client.createCollection(this.collectionName, {
          vectors: {
            size: this.vectorSize,
            distance: 'Cosine',
          },
        });
        console.log(`Collection ${this.collectionName} created`);
      }
    } catch (error) {
      console.error('Error initializing collection:', error);
    }
  }

  /**
   * 添加文档块到向量数据库
   */
  async addChunks(chunks: DocumentChunk[]): Promise<void> {
    try {
      // 批量生成嵌入向量
      const texts = chunks.map((chunk) => chunk.content);
      const embeddings = await openAIService.createEmbeddings(texts);

      // 准备向量数据
      const points = chunks.map((chunk, index) => ({
        id: chunk.id,
        vector: embeddings[index],
        payload: {
          content: chunk.content,
          documentId: chunk.documentId,
          metadata: chunk.metadata,
        },
      }));

      // 批量插入
      await this.client.upsert(this.collectionName, {
        wait: true,
        points,
      });

      console.log(`Added ${chunks.length} chunks to vector database`);
    } catch (error) {
      console.error('Error adding chunks to vector database:', error);
      throw error;
    }
  }

  /**
   * 搜索相似文档
   */
  async search(
    queryVector: number[],
    topK: number = 10,
    filters?: Record<string, any>
  ): Promise<Array<{ id: string; score: number; payload: any }>> {
    try {
      const searchParams: any = {
        vector: queryVector,
        limit: topK,
        with_payload: true,
      };

      if (filters) {
        searchParams.filter = {
          must: Object.entries(filters).map(([key, value]) => ({
            key: `metadata.${key}`,
            match: { value },
          })),
        };
      }

      const results = await this.client.search(this.collectionName, searchParams);

      return results.map((result) => ({
        id: result.id as string,
        score: result.score || 0,
        payload: result.payload,
      }));
    } catch (error) {
      console.error('Error searching vector database:', error);
      throw error;
    }
  }

  /**
   * 删除文档的所有块
   */
  async deleteDocumentChunks(documentId: string): Promise<void> {
    try {
      await this.client.delete(this.collectionName, {
        wait: true,
        filter: {
          must: [
            {
              key: 'documentId',
              match: { value: documentId },
            },
          ],
        },
      });
      console.log(`Deleted chunks for document ${documentId}`);
    } catch (error) {
      console.error('Error deleting document chunks:', error);
      throw error;
    }
  }

  /**
   * 获取文档的所有切片
   */
  async getDocumentChunks(documentId: string): Promise<DocumentChunk[]> {
    try {
      const results = await this.client.scroll(this.collectionName, {
        filter: {
          must: [
            {
              key: 'documentId',
              match: { value: documentId },
            },
          ],
        },
        limit: 1000, // 最多返回1000个切片
        with_payload: true,
      });

      if (!results.points || results.points.length === 0) {
        console.log(`No chunks found for document ${documentId}`);
        return [];
      }

      return results.points
        .filter(point => point.payload && point.payload.content) // 过滤无效数据
        .map((point) => ({
          id: point.id as string,
          documentId: (point.payload?.documentId as string) || documentId,
          content: (point.payload?.content as string) || '',
          metadata: (point.payload?.metadata as any) || {},
        }));
    } catch (error) {
      console.error('Error getting document chunks:', error);
      throw error;
    }
  }

  /**
   * 获取集合统计信息
   */
  async getStats(): Promise<{
    totalPoints: number;
    vectorSize: number;
  }> {
    try {
      const collection = await this.client.getCollection(this.collectionName);
      return {
        totalPoints: collection.points_count || 0,
        vectorSize: this.vectorSize,
      };
    } catch (error) {
      console.error('Error getting collection stats:', error);
      return {
        totalPoints: 0,
        vectorSize: this.vectorSize,
      };
    }
  }
}

export const vectorService = new VectorService();

