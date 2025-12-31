import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { randomUUID } from 'crypto';
import { createDataSource, dataSourceStore } from '../../models/data-source.model';
import { getFileType, processFileAsync } from '../../utils/data';
import { indexingService } from '../../indexing/indexing.service';
import { DataSource } from '../../types';

const router = Router();

// 1. 配置存储方式 - 使用磁盘存储
const storage = multer.diskStorage({
  // 指定文件保存目录
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  // 自定义文件名生成规则
  filename: (req, file, cb) => {
    // 使用安全的文件名保存到磁盘（避免中文和特殊字符问题）
    // 使用时间戳 + UUID + 原始扩展名
    const timestamp = Date.now();
    const uuid = randomUUID().split('-')[0]; // 使用UUID的前8位
    const ext = path.extname(file.originalname || '').toLowerCase();
    // 保存的文件名只包含ASCII字符，避免编码问题
    const safeFileName = `${timestamp}-${uuid}${ext}`;
    cb(null, safeFileName);
  },
});

// 2. 创建 multer 实例
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 限制文件大小为 10MB
  },
  // 文件过滤器：确保正确处理文件名编码
  fileFilter: (req, file, cb) => {
    // 修复文件名编码问题
    if (file.originalname) {
      try {
        // 如果文件名是latin1编码的，转换为UTF-8
        file.originalname = Buffer.from(file.originalname, 'latin1').toString('utf8');
      } catch (e) {
        // 如果转换失败，保持原样
      }
    }
    cb(null, true);
  },
});

/**
 * 上传并处理数据文件
 * 文件信息保存在 req.file
 */
router.post('/upload', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = req.file.path;
    // 正确处理UTF-8编码的文件名
    let fileName = req.file.originalname;
    
    // 优先使用请求头中的文件名（前端已正确编码）
    if (req.headers['x-file-name']) {
      const encodedName = req.headers['x-file-name'] as string;
      try {
        fileName = decodeURIComponent(encodedName);
      } catch (e) {
        // 如果解码失败，继续使用原始文件名
        console.warn('Failed to decode filename from header:', e);
      }
    }
    
    // 如果文件名仍然是乱码（包含latin1字符但不包含中文），尝试转换
    if (fileName && !/[\u4e00-\u9fa5]/.test(fileName) && /[\u0080-\u00FF]/.test(fileName)) {
      try {
        const utf8Name = Buffer.from(fileName, 'latin1').toString('utf8');
        // 如果转换后包含中文，说明转换成功
        if (/[\u4e00-\u9fa5]/.test(utf8Name)) {
          fileName = utf8Name;
        }
      } catch (e) {
        // 转换失败，保持原样
        console.warn('Failed to convert filename encoding:', e);
      }
    }
    
    const fileType = getFileType(fileName);

    // 创建数据源记录
    const dataSource = await createDataSource(fileName, fileType, filePath);

    // 异步处理文件
    processFileAsync(dataSource).catch(console.error);

    // 设置正确的响应头
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json({
      success: true,
      dataSource: {
        ...dataSource,
        source: fileName, // 返回文件名而不是路径
      },
    });
  } catch (error: any) {
    console.error('Error uploading file:', error);
    res.status(500).json({ error: error.message || 'Failed to upload file' });
  }
});

/**
 * 获取所有数据源
 */
router.get('/list', async (req: Request, res: Response) => {
  try {
    const sources = await dataSourceStore.findAll();
    // 设置正确的响应头
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json({
      success: true,
      data: sources.map(source => ({
        ...source,
        // 如果source是文件路径，提取文件名；否则直接使用（已经是文件名）
        name: source.name || path.basename(source.source),
        source: path.basename(source.source), // 只返回文件名
      })),
    });
  } catch (error: any) {
    console.error('Error listing data sources:', error);
    res.status(500).json({ error: error.message || 'Failed to list data sources' });
  }
});

/**
 * 获取单个数据源
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const source = await dataSourceStore.findById(req.params.id);
    if (!source) {
      return res.status(404).json({ error: 'Data source not found' });
    }
    res.json({
      success: true,
      data: {
        ...source,
        source: path.basename(source.source),
      },
    });
  } catch (error: any) {
    console.error('Error getting data source:', error);
    res.status(500).json({ error: error.message || 'Failed to get data source' });
  }
});

/**
 * 删除数据源
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const source = await dataSourceStore.findById(req.params.id);
    if (!source) {
      return res.status(404).json({ error: 'Data source not found' });
    }

    // 删除文件（source 是完整路径）
    try {
      const filePath = path.isAbsolute(source.source)
        ? source.source
        : path.join(process.cwd(), source.source);
      await fs.unlink(filePath);
      console.log(`Deleted file: ${filePath}`);
    } catch (error: any) {
      // 文件不存在或已删除，继续执行
      if (error.code !== 'ENOENT') {
        console.warn('Error deleting file:', error.message);
      }
    }

    // 删除索引
    await indexingService.deleteDocumentIndex(source.id);

    // 删除数据源记录
    await dataSourceStore.delete(req.params.id);

    res.json({ success: true, message: 'Data source deleted' });
  } catch (error: any) {
    console.error('Error deleting data source:', error);
    res.status(500).json({ error: error.message || 'Failed to delete data source' });
  }
});

/**
 * 获取索引统计
 */
router.get('/stats/index', async (req: Request, res: Response) => {
  try {
    const stats = await indexingService.getIndexStats();
    res.json({ success: true, data: stats });
  } catch (error: any) {
    console.error('Error getting index stats:', error);
    res.status(500).json({ error: error.message || 'Failed to get index stats' });
  }
});

/**
 * 获取文档的切片信息
 */
router.get('/:id/chunks', async (req: Request, res: Response) => {
  try {
    const source = await dataSourceStore.findById(req.params.id);
    if (!source) {
      return res.status(404).json({ error: 'Data source not found' });
    }

    if (source.status !== 'completed') {
      return res.status(400).json({ 
        error: 'Document is not processed yet',
        status: source.status 
      });
    }

    const { vectorService } = await import('../../services/vector.service');
    const chunks = await vectorService.getDocumentChunks(source.id);

    // 按chunkIndex排序
    chunks.sort((a, b) => {
      const aIndex = a.metadata?.chunkIndex || 0;
      const bIndex = b.metadata?.chunkIndex || 0;
      return aIndex - bIndex;
    });

    // 确保数据格式正确
    const processedChunks = chunks.map((chunk, index) => {
      const content = chunk.content || '';
      const metadata = chunk.metadata || {};
      const chunkIndex = metadata.chunkIndex !== undefined ? metadata.chunkIndex : index;
      const startIndex = metadata.startIndex !== undefined ? metadata.startIndex : 0;
      const endIndex = metadata.endIndex !== undefined ? metadata.endIndex : content.length;
      const contentLength = content.length;

      return {
        id: chunk.id || `chunk-${index}`,
        content: content,
        chunkIndex: chunkIndex,
        startIndex: startIndex,
        endIndex: endIndex,
        contentLength: contentLength,
        metadata: metadata,
      };
    });

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json({
      success: true,
      data: {
        documentId: source.id,
        documentName: source.name || '未知文档',
        totalChunks: processedChunks.length,
        chunks: processedChunks,
      },
    });
  } catch (error: any) {
    console.error('Error getting document chunks:', error);
    res.status(500).json({ error: error.message || 'Failed to get document chunks' });
  }
});

export default router;

