# RAG System - Multi-source Multi-modal Data Processing

一个基于 TypeScript + React 的完整 RAG（检索增强生成）系统，支持多源、多模态数据的接入、清洗、管理和智能检索。

## 功能特性

- 🔌 **多源数据接入**：支持文本、PDF、Word、Excel、HTML等多种格式
- 🎨 **多模态支持**：文本、图像、音频数据处理
- 🧹 **数据清洗**：自动化的数据预处理和清洗管道
- 📊 **数据管理**：智能切片、向量化、索引管理
- 🔍 **混合检索**：结合语义检索和关键词检索
- 🎯 **意图识别**：智能识别用户查询意图
- 🔄 **动态路由**：根据查询内容动态选择检索策略
- 📈 **重排序**：基于相关性的结果重排序
- 🤖 **LLM集成**：使用 OpenAI API 进行生成和推理

## 技术栈

### 后端
- Node.js + TypeScript
- Express
- OpenAI API (GPT-4 + text-embedding-3-small) (LLM/Embeddings)
- Qdrant (向量数据库)
- 多格式文件解析 (PDF, Word, Excel, HTML等)

### 前端
- React 18 + TypeScript
- Vite
- Ant Design
- Axios

## 项目结构

```
rag_front/
├── backend/                          # 后端服务
│   ├── src/                          # 源代码目录
│   │   ├── api/                      # API 路由模块
│   │   │   ├── index.ts              # Express 应用创建和中间件配置
│   │   │   └── routes/               # API 路由定义
│   │   │       ├── data.routes.ts    # 数据管理 API（上传、列表、删除、切片查看）
│   │   │       └── query.routes.ts   # 查询 API（RAG 查询、意图识别）
│   │   ├── config/                   # 配置文件
│   │   │   └── env.ts                # 环境变量配置和验证
│   │   ├── data/                     # 数据加载和清洗模块
│   │   │   ├── loaders/              # 数据加载器
│   │   │   │   ├── base.loader.ts    # 基础加载器抽象类
│   │   │   │   ├── text.loader.ts    # 文本文件加载器
│   │   │   │   ├── pdf.loader.ts     # PDF 文件加载器
│   │   │   │   ├── word.loader.ts    # Word 文档加载器
│   │   │   │   ├── excel.loader.ts   # Excel 文件加载器
│   │   │   │   ├── html.loader.ts    # HTML 文件加载器
│   │   │   │   └── index.ts          # 加载器工厂类
│   │   │   └── cleaners/             # 数据清洗模块
│   │   │       └── data.cleaner.ts   # 文本清洗、关键词提取
│   │   ├── indexing/                 # 索引和切片模块
│   │   │   ├── chunking.strategy.ts  # 文档切片策略（按大小、按句子、智能）
│   │   │   └── indexing.service.ts   # 索引服务（切片+向量化+存储）
│   │   ├── models/                   # 数据模型
│   │   │   └── data-source.model.ts  # 数据源模型和存储
│   │   ├── retrieval/                # 检索模块
│   │   │   ├── semantic.search.ts   # 语义搜索
│   │   │   ├── keyword.search.ts    # 关键词搜索
│   │   │   ├── hybrid.retriever.ts  # 混合检索（语义+关键词）
│   │   │   ├── reranker.ts          # 结果重排序
│   │   │   ├── router.ts            # 动态路由选择
│   │   │   └── query.service.ts     # 查询服务（整合所有检索功能）
│   │   ├── services/                # 核心服务
│   │   │   ├── openai.service.ts    # OpenAI API 服务（Embeddings、GPT、意图识别）
│   │   │   └── vector.service.ts    # Qdrant 向量数据库服务
│   │   ├── utils/                   # 工具函数
│   │   │   └── dirs.ts              # 目录创建工具
│   │   └── index.ts                 # 后端服务入口文件
│   ├── data/                        # 数据存储目录
│   │   └── sources.json             # 数据源元数据存储（JSON 文件）
│   ├── uploads/                     # 上传文件存储目录
│   ├── package.json                 # 后端依赖配置
│   └── tsconfig.json               # TypeScript 配置
│
├── frontend/                        # 前端应用
│   ├── src/                         # 源代码目录
│   │   ├── components/             # React 组件
│   │   │   ├── Layout.tsx          # 布局组件（导航栏、菜单）
│   │   │   └── ChunkVisualization.tsx # 切片可视化组件
│   │   ├── pages/                   # 页面组件
│   │   │   ├── QueryPage.tsx       # 查询页面（RAG 查询界面）
│   │   │   └── DataManagementPage.tsx # 数据管理页面（文件上传、列表）
│   │   ├── services/                # API 服务
│   │   │   └── api.ts              # Axios 配置和 API 调用封装
│   │   ├── App.tsx                 # 根组件
│   │   ├── App.css                 # 应用样式
│   │   ├── main.tsx                # 应用入口文件
│   │   ├── index.css               # 全局样式
│   │   └── vite-env.d.ts           # Vite 类型定义
│   ├── index.html                   # HTML 模板
│   ├── package.json                 # 前端依赖配置
│   ├── tsconfig.json               # TypeScript 配置
│   ├── tsconfig.node.json          # Node.js TypeScript 配置
│   └── vite.config.ts              # Vite 构建配置
│
├── shared/                          # 共享代码
│   └── types/                       # 共享类型定义
│       └── index.ts                # TypeScript 类型定义（DataSource、QueryRequest 等）
│
├── .gitignore                       # Git 忽略文件配置
├── docker-compose.yml              # Docker Compose 配置（Qdrant）
├── package.json                    # 根目录 package.json（工作区配置）
├── check-backend.js               # 后端健康检查脚本
├── README.md                       # 项目说明文档
├── SETUP.md                        # 详细安装和启动指南
├── QUICK_START.md                  # 快速启动指南
└── TROUBLESHOOTING.md              # 故障排除指南
```

### 核心模块说明

#### 后端模块

1. **数据接入模块** (`backend/src/data/loaders/`)
   - 支持多种格式：TXT, PDF, Word, Excel, HTML
   - 可扩展的多模态支持架构
   - 工厂模式实现，易于添加新的数据源类型
   - 每个加载器继承 `BaseLoader` 抽象类

2. **数据清洗模块** (`backend/src/data/cleaners/`)
   - 自动文本清洗和预处理
   - 关键词提取（基于 TF-IDF）
   - 停用词过滤
   - 文本标准化（大小写、空白字符处理）

3. **数据管理模块** (`backend/src/indexing/`)
   - **切片策略** (`chunking.strategy.ts`): 
     - 按大小切片：固定字符数切片
     - 按句子切片：基于句子边界切片
     - 智能切片：根据文档类型自动选择策略
   - **索引服务** (`indexing.service.ts`): 
     - 文档切片
     - 使用 OpenAI Embeddings 进行向量化
     - 向量数据存储到 Qdrant

4. **检索模块** (`backend/src/retrieval/`)
   - **语义搜索** (`semantic.search.ts`): 基于向量相似度的语义检索
   - **关键词搜索** (`keyword.search.ts`): 基于 TF-IDF 的关键词匹配
   - **混合检索** (`hybrid.retriever.ts`): 融合语义和关键词结果（权重可调）
   - **重排序** (`reranker.ts`): 使用 OpenAI 对检索结果重新排序
   - **动态路由** (`router.ts`): 根据查询意图和复杂度动态选择检索策略
   - **查询服务** (`query.service.ts`): 整合所有检索功能，提供统一的查询接口

5. **服务层** (`backend/src/services/`)
   - **OpenAI 服务** (`openai.service.ts`): 
     - 文本嵌入向量生成（Embeddings）
     - GPT-4 对话生成
     - 意图识别
     - 结果重排序
   - **向量服务** (`vector.service.ts`): 
     - Qdrant 向量数据库操作
     - 向量存储和检索
     - 集合管理

6. **API 路由** (`backend/src/api/routes/`)
   - **数据管理 API** (`data.routes.ts`): 
     - `POST /api/data/upload` - 文件上传
     - `GET /api/data/list` - 获取数据源列表
     - `GET /api/data/:id` - 获取单个数据源
     - `GET /api/data/:id/chunks` - 获取文档切片信息
     - `DELETE /api/data/:id` - 删除数据源
     - `GET /api/data/stats/index` - 获取索引统计
   - **查询 API** (`query.routes.ts`): 
     - `POST /api/query` - 执行 RAG 查询
     - `POST /api/query/intent` - 识别查询意图

#### 前端模块

1. **页面组件** (`frontend/src/pages/`)
   - **查询页面** (`QueryPage.tsx`): 
     - RAG 查询界面
     - 支持混合检索、重排序配置
     - 查询结果展示（回答、来源、意图）
     - 实时查询状态反馈
   - **数据管理页面** (`DataManagementPage.tsx`): 
     - 文件上传功能
     - 数据源列表展示
     - 处理状态监控
     - 切片可视化入口

2. **通用组件** (`frontend/src/components/`)
   - **布局组件** (`Layout.tsx`): 
     - 导航栏
     - 侧边菜单
     - 页面布局容器
   - **切片可视化** (`ChunkVisualization.tsx`): 
     - 文档切片分布图
     - 切片列表和详情展示
     - 交互式可视化

3. **服务层** (`frontend/src/services/`)
   - **API 服务** (`api.ts`): 
     - Axios 实例配置
     - 所有后端 API 调用的封装
     - 错误处理和响应拦截

#### 共享模块

- **类型定义** (`shared/types/index.ts`): 
  - `DataSource` - 数据源类型
  - `DocumentChunk` - 文档切片类型
  - `QueryRequest` / `QueryResponse` - 查询请求和响应类型
  - `QueryIntent` - 查询意图类型
  - `RetrievalResult` - 检索结果类型
  - `IndexStats` - 索引统计类型

## 快速开始

### 1. 安装依赖

```bash
npm run install:all
```

### 2. 配置环境变量

在 `backend` 目录创建 `.env` 文件：

```env
OPENAI_API_KEY=your_openai_api_key
QDRANT_URL=http://localhost:6333
QDRANT_API_KEY=
PORT=3001
```

### 3. 启动向量数据库

**方式一：使用 Docker（推荐）**

确保 Docker Desktop 已启动，然后运行：

```bash
docker-compose up -d
# 或
docker run -d -p 6333:6333 -p 6334:6334 --name qdrant qdrant/qdrant
```

**如果 Docker 无法使用，可以：**
- 本地安装 Qdrant（参考 SETUP.md）
- 使用 Qdrant Cloud 云端服务

### 4. 启动开发服务器

```bash
npm run dev
```

后端服务：http://localhost:3001
前端应用：http://localhost:5173

## API 文档

### 数据管理

- `POST /api/data/upload` - 上传数据文件
- `GET /api/data/list` - 获取数据列表
- `DELETE /api/data/:id` - 删除数据

### 查询

- `POST /api/query` - 执行RAG查询
- `POST /api/query/intent` - 识别查询意图

## 开发

### 后端开发

```bash
cd backend
npm run dev
```

### 前端开发

```bash
cd frontend
npm run dev
```

## 许可证

MIT

