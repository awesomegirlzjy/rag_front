// 共享类型定义（从 shared/types 复制）

export interface DataSource {
  id: string;
  name: string;
  type: 'text' | 'pdf' | 'word' | 'excel' | 'html' | 'image' | 'audio';
  source: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: string;
  updatedAt: string;
  metadata?: Record<string, any>;
}

export interface DocumentChunk {
  id: string;
  documentId: string;
  content: string;
  metadata: {
    chunkIndex: number;
    startIndex: number;
    endIndex: number;
    [key: string]: any;
  };
  embedding?: number[];
}

export interface QueryIntent {
  intent: 'question' | 'search' | 'summary' | 'analysis' | 'comparison' | 'other';
  confidence: number;
  entities?: string[];
  keywords?: string[];
}

export interface RetrievalResult {
  chunk: DocumentChunk;
  score: number;
  source: string;
  metadata?: Record<string, any>;
}

export interface QueryRequest {
  query: string;
  topK?: number;
  filters?: Record<string, any>;
  useRerank?: boolean;
  useHybrid?: boolean;
}

export interface QueryResponse {
  answer: string;
  sources: RetrievalResult[];
  intent: QueryIntent;
  processingTime: number;
  metadata?: Record<string, any>;
}

export interface IndexStats {
  totalDocuments: number;
  totalChunks: number;
  vectorDimensions: number;
  lastUpdated?: string;
}

