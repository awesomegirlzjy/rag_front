import { Router, Request, Response } from 'express';
import { queryService } from '../../retrieval/query.service';
import { QueryRequest } from '../../types';
import { z } from 'zod';

const router = Router();

// 验证查询请求的schema
const queryRequestSchema = z.object({
  query: z.string().min(1).max(1000),
  topK: z.number().int().min(1).max(50).optional(),
  filters: z.record(z.any()).optional(),
  useRerank: z.boolean().optional(),
  useHybrid: z.boolean().optional(),
});

/**
 * 执行RAG查询
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    // 验证请求
    const validated = queryRequestSchema.parse(req.body);
    const queryRequest: QueryRequest = {
      query: validated.query,
      topK: validated.topK,
      filters: validated.filters,
      useRerank: validated.useRerank,
      useHybrid: validated.useHybrid,
    };

    // 执行查询
    const result = await queryService.query(queryRequest);

    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Invalid request',
        details: error.errors,
      });
    }

    console.error('Error executing query:', error);
    res.status(500).json({
      error: error.message || 'Failed to execute query',
    });
  }
});

/**
 * 识别查询意图
 */
router.post('/intent', async (req: Request, res: Response) => {
  try {
    const { query } = req.body;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Query is required' });
    }

    const intent = await queryService.identifyIntent(query);

    res.json({
      success: true,
      data: intent,
    });
  } catch (error: any) {
    console.error('Error identifying intent:', error);
    res.status(500).json({
      error: error.message || 'Failed to identify intent',
    });
  }
});

export default router;

