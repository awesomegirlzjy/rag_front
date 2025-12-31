# 故障排除指南

## Docker 相关问题

### 错误：无法连接到 Docker API

```
failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine
```

#### 原因分析
这个错误表示 Docker Desktop 没有运行或未正确安装。

#### 解决步骤

**1. 检查 Docker Desktop 是否已安装**
- Windows: 检查开始菜单中是否有 "Docker Desktop"
- 如果没有，从 [Docker 官网](https://www.docker.com/products/docker-desktop/) 下载安装

**2. 启动 Docker Desktop**
- 从开始菜单启动 Docker Desktop
- 等待 Docker 完全启动（系统托盘图标不再闪烁）
- 图标应该显示为绿色/正常状态

**3. 验证 Docker 是否运行**
```bash
# 检查 Docker 版本
docker --version

# 检查 Docker 是否响应
docker ps
```

**4. 如果 Docker Desktop 无法启动**

**Windows 用户：**
- 确保已启用 WSL 2：
  ```powershell
  # 以管理员身份运行 PowerShell
  wsl --install
  ```
- 检查虚拟化是否启用（在 BIOS 中）
- 重启计算机

**5. 使用替代方案**

如果 Docker 无法使用，有以下替代方案：

**方案 A：本地安装 Qdrant**
```bash
# 使用 Chocolatey
choco install qdrant

# 或从 GitHub 下载
# https://github.com/qdrant/qdrant/releases
```

**方案 B：使用 Qdrant Cloud**
1. 访问 https://cloud.qdrant.io/
2. 注册账号并创建集群
3. 在 `.env` 文件中更新连接信息：
   ```env
   QDRANT_URL=https://your-cluster.qdrant.io
   QDRANT_API_KEY=your-api-key
   ```

### 错误：端口已被占用

```
Error: bind: address already in use :6333
```

#### 解决方案

**1. 查找占用端口的进程**
```bash
# Windows
netstat -ano | findstr :6333

# 会显示进程 ID (PID)
```

**2. 停止占用端口的进程**
```bash
# Windows
taskkill /PID <进程ID> /F

# 或停止 Docker 容器
docker stop qdrant
docker rm qdrant
```

**3. 使用其他端口**
修改 `backend/.env` 文件：
```env
QDRANT_URL=http://localhost:6334
```

并相应修改 Docker 命令：
```bash
docker run -d -p 6334:6333 qdrant/qdrant
```

## Qdrant 连接问题

### 错误：无法连接到 Qdrant

```
Error: connect ECONNREFUSED 127.0.0.1:6333
```

#### 解决方案

**1. 检查 Qdrant 是否运行**
```bash
curl http://localhost:6333/health
```

**2. 检查防火墙设置**
- Windows: 确保防火墙允许端口 6333
- 检查是否有安全软件阻止连接

**3. 检查配置**
- 确认 `.env` 文件中的 `QDRANT_URL` 正确
- 如果使用 Docker，确认端口映射正确

## 文件名乱码问题

### 问题：上传的文件名显示为乱码

#### 解决方案

已修复！确保：
1. 使用最新版本的代码
2. 浏览器支持 UTF-8 编码
3. 后端和前端都已重启

如果仍有问题：
- 检查浏览器控制台是否有错误
- 检查后端日志
- 确保所有文件使用 UTF-8 编码保存

## OpenAI API 问题

### 错误：API Key 无效

```
Error: Invalid API Key
```

#### 解决方案

1. 检查 `.env` 文件中的 `OPENAI_API_KEY` 是否正确
2. 确保 API Key 以 `sk-` 开头
3. 检查 API Key 是否过期或被撤销
4. 确认账户有足够的额度

### 错误：API 请求超时

```
Error: Request timeout
```

#### 解决方案

1. 检查网络连接
2. 增加超时时间（在 `backend/src/services/openai.service.ts` 中）
3. 检查 OpenAI 服务状态：https://status.openai.com/

## 文件上传问题

### 错误：文件上传失败

#### 解决方案

1. **检查文件大小**
   - 最大文件大小：10MB
   - 如果文件过大，需要压缩或分割

2. **检查文件格式**
   - 支持格式：TXT, PDF, Word, Excel, HTML, 图片, 音频
   - 确保文件扩展名正确

3. **检查后端日志**
   ```bash
   cd backend
   npm run dev
   # 查看控制台输出的错误信息
   ```

4. **检查上传目录权限**
   - 确保 `backend/uploads/` 目录存在且可写

## 前端构建问题

### 错误：模块未找到

```
Error: Cannot find module 'xxx'
```

#### 解决方案

1. **重新安装依赖**
   ```bash
   cd frontend
   rm -rf node_modules package-lock.json
   npm install
   ```

2. **检查 Node.js 版本**
   ```bash
   node --version
   # 应该是 18.x 或更高
   ```

### 错误：端口已被占用

```
Error: Port 5173 is already in use
```

#### 解决方案

1. **查找占用端口的进程**
   ```bash
   netstat -ano | findstr :5173
   ```

2. **停止进程或使用其他端口**
   - 修改 `frontend/vite.config.ts` 中的端口号

## 类型错误

### 错误：TypeScript 类型错误

#### 解决方案

1. **运行类型检查**
   ```bash
   cd backend
   npm run type-check
   ```

2. **确保所有类型定义正确**
   - 检查 `shared/types/index.ts`
   - 确保前后端使用相同的类型定义

## 性能问题

### 问题：查询速度慢

#### 优化建议

1. **减少返回的文档数量**
   - 在查询时设置较小的 `topK` 值

2. **使用缓存**
   - 考虑添加 Redis 缓存常用查询结果

3. **优化向量数据库**
   - 使用更快的向量数据库（如 Milvus）
   - 优化索引参数

### 问题：内存占用高

#### 优化建议

1. **减少批量处理大小**
   - 在索引时处理更小的批次

2. **使用流式处理**
   - 对于大文件，使用流式读取

## 获取帮助

如果以上方案都无法解决问题：

1. 检查项目 Issues
2. 查看后端和前端日志
3. 检查系统资源（CPU、内存、磁盘）
4. 确认所有依赖版本兼容

