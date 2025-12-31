import { createApp } from './api';
import { config } from './config/env';
import { ensureDirectories } from './utils/dirs';

async function startServer() {
  try {
    // 确保必要的目录存在
    await ensureDirectories();

    const app = createApp();
    const PORT = config.port;

    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 RAG Backend Server running on http://localhost:${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/health`);
      console.log(`📁 Data API: http://localhost:${PORT}/api/data`);
      console.log(`🔍 Query API: http://localhost:${PORT}/api/query`);
    });

    // 处理服务器错误
    server.on('error', (error: any) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use. Please use a different port or stop the process using this port.`);
        console.error(`   You can change the port in backend/.env file: PORT=3002`);
      } else {
        console.error('❌ Server error:', error);
      }
      process.exit(1);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

// 优雅关闭
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  process.exit(0);
});

