# 快速启动指南

## 问题：Vite 代理错误

如果看到以下错误：
```
[vite] http proxy error: /api/data/list
AggregateError at internalConnectMultiple
```

**这表示前端无法连接到后端服务器。**

## 解决步骤

### 1. 检查后端是否运行

在项目根目录运行：
```bash
npm run check:backend
```

或者手动检查：
```bash
curl http://localhost:3001/health
```

### 2. 启动后端服务器

如果后端没有运行，在**单独的终端**中启动：

```bash
cd backend
npm run dev
```

你应该看到：
```
🚀 RAG Backend Server running on http://localhost:3001
📊 Health check: http://localhost:3001/health
📁 Data API: http://localhost:3001/api/data
🔍 Query API: http://localhost:3001/api/query
```

### 3. 启动前端服务器

在**另一个终端**中：

```bash
cd frontend
npm run dev
```

### 4. 验证连接

- 前端：http://localhost:5173
- 后端健康检查：http://localhost:3001/health
- 后端 API：http://localhost:3001/api/data/list

## 常见问题

### 问题：端口 3001 已被占用

**解决方案：**

1. 查找占用端口的进程：
   ```bash
   # Windows
   netstat -ano | findstr :3001
   ```

2. 停止进程或更改端口：
   - 修改 `backend/.env` 文件：
     ```env
     PORT=3002
     ```
   - 同时修改 `frontend/vite.config.ts` 中的代理目标：
     ```typescript
     target: 'http://localhost:3002',
     ```

### 问题：后端启动失败

**检查：**

1. 确保已安装依赖：
   ```bash
   cd backend
   npm install
   ```

2. 检查 `.env` 文件是否存在：
   ```bash
   cd backend
   cp .env.example .env
   ```

3. 查看错误信息：
   - 检查控制台输出的错误
   - 确保 OpenAI API Key 已配置（虽然不影响启动，但会影响功能）

### 问题：前端仍然无法连接

**解决方案：**

1. **清除缓存并重启：**
   ```bash
   # 停止所有服务（Ctrl+C）
   # 清除 node_modules（可选）
   rm -rf node_modules
   npm install
   
   # 重新启动
   ```

2. **检查防火墙：**
   - 确保防火墙允许本地端口 3001 和 5173

3. **使用完整 URL：**
   - 如果代理仍有问题，可以临时修改 `frontend/src/services/api.ts`：
     ```typescript
     baseURL: 'http://localhost:3001/api',
     ```
   - 注意：这会导致 CORS 问题，需要确保后端 CORS 配置正确

## 正确的启动顺序

1. ✅ 启动后端（端口 3001）
2. ✅ 等待后端完全启动
3. ✅ 启动前端（端口 5173）
4. ✅ 访问 http://localhost:5173

## 使用 concurrently 同时启动（推荐）

在项目根目录：
```bash
npm run dev
```

这会同时启动前端和后端，但需要确保：
- 所有依赖已安装
- `.env` 文件已配置
- 端口未被占用

