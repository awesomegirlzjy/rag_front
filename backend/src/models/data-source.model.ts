import { DataSource } from '../types';
import { randomUUID } from 'crypto';
import fs from 'fs/promises';
import path from 'path';

// 简单的内存存储（生产环境应使用数据库）
class DataSourceStore {
  private sources: Map<string, DataSource> = new Map();
  private storagePath: string;

  constructor() {
    this.storagePath = path.join(process.cwd(), 'data', 'sources.json');
    this.loadFromDisk();
  }

  async save(source: DataSource): Promise<DataSource> {
    this.sources.set(source.id, source);
    await this.saveToDisk();
    return source;
  }

  async findById(id: string): Promise<DataSource | null> {
    return this.sources.get(id) || null;
  }

  async findAll(): Promise<DataSource[]> {
    return Array.from(this.sources.values());
  }

  async delete(id: string): Promise<boolean> {
    const deleted = this.sources.delete(id);
    if (deleted) {
      await this.saveToDisk();
    }
    return deleted;
  }

  private async loadFromDisk() {
    try {
      const data = await fs.readFile(this.storagePath, 'utf-8');
      const sources = JSON.parse(data) as DataSource[];
      sources.forEach(source => this.sources.set(source.id, source));
    } catch (error) {
      // 文件不存在，使用空存储
      console.log('No existing data sources found, starting fresh');
    }
  }

  private async saveToDisk() {
    try {
      const dir = path.dirname(this.storagePath);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(
        this.storagePath,
        JSON.stringify(Array.from(this.sources.values()), null, 2),
        'utf-8'
      );
    } catch (error) {
      console.error('Error saving data sources to disk:', error);
    }
  }
}

export const dataSourceStore = new DataSourceStore();

export async function createDataSource(
  name: string,
  type: DataSource['type'],
  source: string
): Promise<DataSource> {
  const dataSource: DataSource = {
    id: randomUUID(),
    name,
    type,
    source,
    status: 'pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return dataSourceStore.save(dataSource);
}

