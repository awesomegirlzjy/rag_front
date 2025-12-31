import { LoadedDocument } from '../data/loaders/base.loader';
import { DocumentChunk } from '../types';

export interface ChunkingOptions {
  chunkSize?: number;
  chunkOverlap?: number;
  separator?: string;
}

export class ChunkingStrategy {
  /**
   * 按字符数切片（简单策略）
   */
  static chunkBySize(
    document: LoadedDocument,
    options: ChunkingOptions = {}
  ): DocumentChunk[] {
    const {
      chunkSize = 1000,
      chunkOverlap = 200,
      separator = '\n\n',
    } = options;

    const content = document.content;
    const chunks: DocumentChunk[] = [];

    // 先按分隔符分割
    const sections = content.split(separator);
    let currentChunk = '';
    let chunkIndex = 0;
    let startIndex = 0;

    for (const section of sections) {
      // 如果当前块加上新段落超过大小限制
      if (currentChunk.length + section.length > chunkSize && currentChunk.length > 0) {
        // 保存当前块
        chunks.push({
          id: `${document.id}-chunk-${chunkIndex}`,
          documentId: document.id,
          content: currentChunk.trim(),
          metadata: {
            chunkIndex,
            startIndex,
            endIndex: startIndex + currentChunk.length,
            source: document.metadata.source,
            type: document.metadata.type,
          },
        });

        // 开始新块，保留重叠部分
        const overlapText = currentChunk.slice(-chunkOverlap);
        currentChunk = overlapText + separator + section;
        startIndex = startIndex + currentChunk.length - overlapText.length - section.length - separator.length;
        chunkIndex++;
      } else {
        currentChunk += (currentChunk ? separator : '') + section;
      }
    }

    // 添加最后一个块
    if (currentChunk.trim().length > 0) {
      chunks.push({
        id: `${document.id}-chunk-${chunkIndex}`,
        documentId: document.id,
        content: currentChunk.trim(),
        metadata: {
          chunkIndex,
          startIndex,
          endIndex: startIndex + currentChunk.length,
          source: document.metadata.source,
          type: document.metadata.type,
        },
      });
    }

    return chunks;
  }

  /**
   * 按句子切片（更智能的策略）
   */
  static chunkBySentence(
    document: LoadedDocument,
    options: ChunkingOptions = {}
  ): DocumentChunk[] {
    const {
      chunkSize = 1000,
      chunkOverlap = 200,
    } = options;

    const content = document.content;
    const chunks: DocumentChunk[] = [];

    // 按句子分割（简单实现，可以改进）
    const sentences = content.split(/([.!?]\s+)/);
    let currentChunk = '';
    let chunkIndex = 0;
    let startIndex = 0;

    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i];
      
      if (currentChunk.length + sentence.length > chunkSize && currentChunk.length > 0) {
        chunks.push({
          id: `${document.id}-chunk-${chunkIndex}`,
          documentId: document.id,
          content: currentChunk.trim(),
          metadata: {
            chunkIndex,
            startIndex,
            endIndex: startIndex + currentChunk.length,
            source: document.metadata.source,
            type: document.metadata.type,
          },
        });

        // 保留重叠部分
        const overlapText = currentChunk.slice(-chunkOverlap);
        currentChunk = overlapText + sentence;
        startIndex = startIndex + currentChunk.length - overlapText.length - sentence.length;
        chunkIndex++;
      } else {
        currentChunk += sentence;
      }
    }

    if (currentChunk.trim().length > 0) {
      chunks.push({
        id: `${document.id}-chunk-${chunkIndex}`,
        documentId: document.id,
        content: currentChunk.trim(),
        metadata: {
          chunkIndex,
          startIndex,
          endIndex: startIndex + currentChunk.length,
          source: document.metadata.source,
          type: document.metadata.type,
        },
      });
    }

    return chunks;
  }

  /**
   * 智能切片（结合多种策略）
   */
  static smartChunk(
    document: LoadedDocument,
    options: ChunkingOptions = {}
  ): DocumentChunk[] {
    // 根据文档类型选择策略
    if (document.metadata.type === 'pdf' || document.metadata.type === 'word') {
      return this.chunkBySentence(document, options);
    }
    return this.chunkBySize(document, options);
  }
}

