import path from 'path';
import fs from 'fs/promises';
import { DataSource } from '../types';
import { dataSourceStore } from '../models/data-source.model';
import { dataLoaderFactory } from '../data/loaders';
import { dataCleaner } from '../data/cleaners/data.cleaner';
import { indexingService } from '../indexing/indexing.service';

/**
 * 根据文件扩展名获取文件类型
 */
export function getFileType(filename: string): DataSource['type'] {
  const ext = path.extname(filename).toLowerCase();
  const typeMap: Record<string, DataSource['type']> = {
    '.txt': 'text',
    '.pdf': 'pdf',
    '.doc': 'word',
    '.docx': 'word',
    '.xls': 'excel',
    '.xlsx': 'excel',
    '.html': 'html',
    '.htm': 'html',
    '.jpg': 'image',
    '.jpeg': 'image',
    '.png': 'image',
    '.mp3': 'audio',
    '.wav': 'audio',
  };
  return typeMap[ext] || 'text';
}

/**
 * 异步处理文件：加载 -> 清洗 -> 索引
 */
export async function processFileAsync(dataSource: DataSource): Promise<void> {
  try {
    // 更新状态为处理中
    dataSource.status = 'processing';
    dataSource.updatedAt = new Date().toISOString();
    await dataSourceStore.save(dataSource);

    // 检查文件是否存在（source 是完整路径）
    const filePath = path.isAbsolute(dataSource.source)
      ? dataSource.source
      : path.join(process.cwd(), dataSource.source);
    
    try {
      await fs.access(filePath);
    } catch (error) {
      throw new Error(`File not found: ${filePath}`);
    }

    // 1. 加载数据
    const documents = await dataLoaderFactory.load(dataSource);
    console.log('========= 原始文档数量:', documents.length);
    if (documents.length > 0) {
      console.log('========= 第一个文档示例:');
      console.log('  - ID:', documents[0].id);
      console.log('  - 内容长度:', documents[0].content.length, '字符');
      console.log('  - 内容预览:', documents[0].content.substring(0, 200) + '...');
      console.log('  - 元数据:', documents[0].metadata);
    }

    // 2. 清洗数据
    const cleanedDocuments = dataCleaner.cleanBatch(documents);
    console.log('========= 清洗后文档数量:', cleanedDocuments.length);
    if (cleanedDocuments.length > 0) {
      console.log('========= 第一个清洗后文档示例:');
      console.log('  - ID:', cleanedDocuments[0].id);
      console.log('  - 原始长度:', cleanedDocuments[0].metadata.originalLength, '字符');
      console.log('  - 清洗后长度:', cleanedDocuments[0].metadata.cleanedLength, '字符');
      console.log('  - 减少比例:', cleanedDocuments[0].metadata.reductionRatio);
      console.log('  - 内容预览:', cleanedDocuments[0].content.substring(0, 200) + '...');
      console.log('  - 元数据:', cleanedDocuments[0].metadata);
      
      // 验证清洗结果
      if (cleanedDocuments[0].content.length === 0) {
        console.warn('⚠️  警告: 清洗后内容为空！');
      }
      if (cleanedDocuments[0].metadata.cleanedLength > cleanedDocuments[0].metadata.originalLength) {
        console.warn('⚠️  警告: 清洗后长度大于原始长度，可能存在问题！');
      }
    }

    // 3. 索引数据
    await indexingService.indexDocuments(cleanedDocuments);

    // 更新状态为完成
    dataSource.status = 'completed';
    dataSource.updatedAt = new Date().toISOString();
    dataSource.metadata = {
      documentCount: cleanedDocuments.length,
      processedAt: new Date().toISOString(),
    };
    await dataSourceStore.save(dataSource);
  } catch (error: any) {
    console.error(`Error processing file ${dataSource.id}:`, error);
    dataSource.status = 'failed';
    dataSource.updatedAt = new Date().toISOString();
    dataSource.metadata = {
      ...dataSource.metadata,
      error: error.message || 'Unknown error',
    };
    await dataSourceStore.save(dataSource);
  }
}

