# 安装和启动指南

## 前置要求

- Node.js 18+ 
- npm 或 yarn
- Docker (用于运行 Qdrant 向量数据库) - **可选，有替代方案**
- OpenAI API Key

## 安装步骤

### 1. 安装所有依赖

```bash
# 安装根目录依赖
npm install

# 安装后端依赖
cd backend
npm install

# 安装前端依赖
cd ../frontend
npm install
```

或者使用一键安装：

```bash
npm run install:all
```

### 2. 配置环境变量

在 `backend` 目录下创建 `.env` 文件（可以复制 `.env.example`）：

```bash
cd backend
cp .env.example .env
```

编辑 `.env` 文件，填入你的 OpenAI API Key：

```env
OPENAI_API_KEY=sk-your-actual-api-key-here
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
OPENAI_CHAT_MODEL=gpt-4-turbo-preview

QDRANT_URL=http://localhost:6333
QDRANT_API_KEY=
QDRANT_COLLECTION=rag_documents

PORT=3001
```

### 3. 启动 Qdrant 向量数据库

#### 方式一：使用 Docker（推荐）

**首先确保 Docker Desktop 已安装并运行：**

1. **Windows 用户：**
   - 下载并安装 [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop/)
   - 启动 Docker Desktop（确保系统托盘中有 Docker 图标）
   - 等待 Docker 完全启动（图标不再闪烁）

2. **检查 Docker 是否运行：**
   ```bash
   docker --version
   docker ps
   ```

3. **启动 Qdrant：**
   ```bash
   # 使用 Docker Compose（推荐）
   docker-compose up -d
   
   # 或者直接使用 Docker
   docker run -d -p 6333:6333 -p 6334:6334 --name qdrant qdrant/qdrant
   ```

4. **验证 Qdrant 是否运行：**
   ```bash
   curl http://localhost:6333/health
   # 或者在浏览器中访问 http://localhost:6333/dashboard
   ```

**如果遇到 Docker 连接错误：**
- 确保 Docker Desktop 已启动（检查系统托盘）
- 重启 Docker Desktop
- 检查 Windows 功能中是否启用了 WSL 2（Docker Desktop 需要）

#### 方式二：使用 Qdrant 本地安装（无需 Docker）

如果无法使用 Docker，可以本地安装 Qdrant：

1. **下载 Qdrant：**
   - Windows: 从 [Qdrant 发布页面](https://github.com/qdrant/qdrant/releases) 下载 Windows 版本
   - 或使用包管理器：
     ```bash
     # 使用 Chocolatey
     choco install qdrant
     
     # 或使用 Scoop
     scoop install qdrant
     ```

2. **启动 Qdrant：**
   ```bash
   qdrant
   ```

3. **验证：**
   ```bash
   curl http://localhost:6333/health
   ```

#### 方式三：使用 Qdrant Cloud（云端服务）

1. 注册 [Qdrant Cloud](https://cloud.qdrant.io/) 账号
2. 创建集群
3. 获取连接 URL 和 API Key
4. 在 `.env` 文件中更新：
   ```env
   QDRANT_URL=https://your-cluster-url.qdrant.io
   QDRANT_API_KEY=your-api-key
   ```

### 4. 启动开发服务器

#### 方式一：分别启动（推荐用于开发）

```bash
# 终端1：启动后端
cd backend
npm run dev

# 终端2：启动前端
cd frontend
npm run dev
```

#### 方式二：同时启动（使用 concurrently）

```bash
npm run dev
```

### 5. 访问应用

- 前端应用：http://localhost:5173
- 后端API：http://localhost:3001
- API健康检查：http://localhost:3001/health
- Qdrant Dashboard：http://localhost:6333/dashboard（如果使用本地 Qdrant）

## 使用指南

### 1. 上传数据

1. 访问 http://localhost:5173/data
2. 点击"选择文件上传"
3. 选择支持的文件格式（TXT, PDF, Word, Excel, HTML等）
4. 文件会自动进行清洗、切片和向量化处理

### 2. 执行查询

1. 访问 http://localhost:5173
2. 在查询框中输入问题
3. 可以调整检索选项：
   - 混合检索：结合语义和关键词搜索
   - 重排序：对结果进行重新排序
   - 返回数量：控制返回的文档数量
4. 点击"查询"或按 Ctrl+Enter

### 3. 查看结果

查询结果包含：
- **回答**：基于检索到的文档生成的回答
- **查询意图**：系统识别的查询意图和关键词
- **参考来源**：检索到的相关文档片段，按相关度排序

## 故障排除

### Docker 相关问题

#### 问题：Docker 连接失败
```
failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine
```

**解决方案：**
1. **确保 Docker Desktop 已启动**
   - 检查系统托盘是否有 Docker 图标
   - 如果没有，启动 Docker Desktop
   - 等待 Docker 完全启动（图标不再闪烁）

2. **重启 Docker Desktop**
   - 右键点击系统托盘的 Docker 图标
   - 选择 "Restart Docker Desktop"
   - 等待重启完成

3. **检查 WSL 2（Windows 用户）**
   - 打开 PowerShell（管理员）
   - 运行：`wsl --status`
   - 如果未安装 WSL 2，运行：`wsl --install`

4. **检查 Docker 服务**
   ```bash
   # 检查 Docker 是否运行
   docker ps
   
   # 如果失败，尝试重启 Docker 服务
   # Windows: 在服务管理器中重启 "Docker Desktop Service"
   ```

5. **使用替代方案**
   - 如果 Docker 无法使用，参考上面的"方式二"或"方式三"使用本地 Qdrant 或云端服务

#### 问题：端口 6333 已被占用
```
Error: bind: address already in use
```

**解决方案：**
```bash
# 查找占用端口的进程
netstat -ano | findstr :6333

# 停止占用端口的进程，或修改 .env 中的 QDRANT_URL 使用其他端口
```

### Qdrant 连接失败

- 确保 Qdrant 正在运行：`curl http://localhost:6333/health`
- 检查防火墙设置
- 检查 `.env` 文件中的 `QDRANT_URL` 配置是否正确

### OpenAI API 错误

- 检查 API Key 是否正确配置
- 确认账户有足够的额度
- 检查网络连接

### 文件上传失败

- 检查文件大小（限制10MB）
- 确认文件格式支持
- 查看后端日志

### 类型错误

- 运行类型检查：`cd backend && npm run type-check`
- 确保所有依赖已正确安装

## 生产环境部署

### 构建项目

```bash
# 构建后端
cd backend
npm run build

# 构建前端
cd ../frontend
npm run build
```

### 运行生产版本

```bash
# 后端
cd backend
npm start

# 前端（需要配置Web服务器，如Nginx）
# 将 frontend/dist 目录部署到Web服务器
```

## 项目结构说明

```
rag_front/
├── backend/              # 后端服务
│   ├── src/
│   │   ├── api/         # API路由
│   │   ├── config/      # 配置文件
│   │   ├── data/        # 数据加载和清洗
│   │   ├── indexing/    # 索引和切片
│   │   ├── models/      # 数据模型
│   │   ├── retrieval/   # 检索模块
│   │   └── services/    # 服务层
│   └── package.json
├── frontend/            # 前端应用
│   ├── src/
│   │   ├── components/  # React组件
│   │   ├── pages/       # 页面
│   │   └── services/    # API服务
│   └── package.json
├── shared/              # 共享类型定义
└── docker-compose.yml   # Docker配置
```

## 下一步

- 添加更多数据源支持
- 优化检索算法
- 添加用户认证
- 实现数据源版本管理
- 添加更多可视化功能
