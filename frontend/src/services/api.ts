import axios from 'axios';
import { QueryRequest, QueryResponse, DataSource, IndexStats } from '../../../shared/types';

const api = axios.create({
  baseURL: '/api',
  timeout: 60000, // 60秒超时
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
  },
  // 确保响应数据正确解析UTF-8
  responseType: 'json',
  transformResponse: [
    (data) => {
      if (typeof data === 'string') {
        try {
          return JSON.parse(data);
        } catch (e) {
          return data;
        }
      }
      return data;
    },
  ],
});

// 查询相关API
export const queryAPI = {
  /**
   * 执行RAG查询
   */
  query: async (request: QueryRequest): Promise<QueryResponse> => {
    const response = await api.post('/query', request);
    return response.data.data;
  },

  /**
   * 识别查询意图
   */
  identifyIntent: async (query: string) => {
    const response = await api.post('/query/intent', { query });
    return response.data.data;
  },
};

// 数据管理相关API
export const dataAPI = {
  /**
   * 上传文件
   */
  upload: async (file: File): Promise<DataSource> => {
    const formData = new FormData();
    formData.append('file', file);
    
    // 将文件名编码后作为请求头发送，以便后端正确处理UTF-8文件名
    const encodedFileName = encodeURIComponent(file.name);
    
    const response = await api.post('/data/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'X-File-Name': encodedFileName,
      },
    });
    return response.data.dataSource;
  },

  /**
   * 获取数据源列表
   */
  list: async (): Promise<DataSource[]> => {
    const response = await api.get('/data/list');
    return response.data.data;
  },

  /**
   * 获取单个数据源
   */
  get: async (id: string): Promise<DataSource> => {
    const response = await api.get(`/data/${id}`);
    return response.data.data;
  },

  /**
   * 删除数据源
   */
  delete: async (id: string): Promise<void> => {
    await api.delete(`/data/${id}`);
  },

  /**
   * 获取索引统计
   */
  getIndexStats: async (): Promise<IndexStats> => {
    const response = await api.get('/data/stats/index');
    return response.data.data;
  },

  /**
   * 获取文档的切片信息
   */
  getChunks: async (id: string) => {
    const response = await api.get(`/data/${id}/chunks`);
    return response.data.data;
  },
};

export default api;

