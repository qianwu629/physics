# Physis 3 部署指南

> **最后更新**: 2026-01-17
> **适用环境**: 开发环境、测试环境、生产环境
> **部署方式**: Docker Compose | 手动部署

---

## 📋 部署前准备

### 环境要求

| 组件 | 最低要求 | 推荐配置 |
|------|----------|----------|
| **操作系统** | Windows 10+、Ubuntu 20.04+、macOS 12+ | Ubuntu 22.04 LTS |
| **CPU** | 2 核心 | 4+ 核心 |
| **内存** | 4 GB | 8+ GB |
| **磁盘** | 20 GB | 50+ GB SSD |
| **Docker** | 20.10+ | 24.0+ |
| **Docker Compose** | 2.0+ | 2.20+ |

### 必需软件

```bash
# 检查 Docker 版本
docker --version
# 输出示例: Docker version 24.0.0

# 检查 Docker Compose 版本
docker-compose --version
# 输出示例: Docker Compose version v2.20.0
```

---

## 🚀 快速部署（Docker Compose）

### 1. 获取项目代码

```bash
# 克隆仓库（如需要）
git clone <repository-url>
cd physis3

# 或直接进入项目目录
cd D:/cty/my_code/physis3
```

### 2. 配置环境变量

```bash
# 复制环境变量模板
cp deploy/.env.example .env

# 编辑环境变量（根据实际环境修改）
# Windows: notepad .env
# Linux/Mac: nano .env 或 vim .env
```

**必须修改的配置项**:

```bash
# 数据库密码（生产环境请使用强密码）
MYSQL_PASSWORD=your_secure_password_here

# JWT 密钥（生产环境请使用随机生成的密钥）
JWT_SECRET_KEY=your-very-secure-random-secret-key-here

# API 基础 URL（根据实际部署环境）
API_BASE_URL=http://your-server-ip:8000
FRONTEND_URL=http://your-server-ip:5173
```

### 3. 启动服务

```bash
# 构建并启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f
```

### 4. 验证部署

**检查服务健康状态**:

```bash
# 后端健康检查
curl http://localhost:8000/health

# 前端访问
# 浏览器打开: http://localhost:5173

# WebSocket 连接测试
# 打开浏览器控制台，检查 WebSocket 连接状态
```

**预期输出**:

```json
// 健康检查响应
{
  "status": "healthy",
  "timestamp": "2026-01-17T12:00:00Z"
}
```

---

## 🔧 手动部署

### 前端部署

#### 1. 安装依赖

```bash
cd frontend
npm install
```

#### 2. 构建生产版本

```bash
npm run build
# 输出目录: frontend/dist/
```

#### 3. 使用 Nginx 托管静态文件

```bash
# 复制构建产物到 Nginx 目录
sudo cp -r frontend/dist/* /var/www/html/physis3/

# 配置 Nginx（使用 deploy/nginx.conf）
sudo cp deploy/nginx.conf /etc/nginx/sites-available/physis3

# 启用配置
sudo ln -s /etc/nginx/sites-available/physis3 /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 后端部署

#### 1. 创建 Python 虚拟环境

```bash
cd backend
python3 -m venv venv

# 激活虚拟环境
# Linux/Mac:
source venv/bin/activate
# Windows:
venv\Scripts\activate
```

#### 2. 安装依赖

```bash
pip install -r requirements.txt
```

#### 3. 配置环境变量

```bash
# 使用 systemd 管理环境变量
sudo cp deploy/physis3-backend.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable physis3-backend
sudo systemctl start physis3-backend
```

#### 4. 使用 Gunicorn 运行（生产环境）

```bash
# 安装 Gunicorn
pip install gunicorn uvicorn[standard]

# 启动服务
gunicorn main:app --workers 4 --bind 0.0.0.0:8000
```

---

## 🗄️ 数据库配置

### MySQL 配置

```bash
# 启动 MySQL 容器
docker-compose up -d mysql

# 创建数据库和用户
docker-compose exec mysql mysql -u root -p

CREATE DATABASE physis3 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'physis3_user'@'%' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON physis3.* TO 'physis3_user'@'%';
FLUSH PRIVILEGES;
```

### Redis 配置

```bash
# 启动 Redis 容器
docker-compose up -d redis

# 验证连接
docker-compose exec redis redis-cli ping
# 输出: PONG
```

### MinIO 配置

```bash
# 启动 MinIO 容器
docker-compose up -d minio

# 访问 MinIO 控制台
# URL: http://localhost:9001
# 用户名: minioadmin
# 密码: minioadmin
```

---

## 🌐 使用 Nginx 反向代理

### 配置 Nginx

```bash
# 复制 Nginx 配置
sudo cp deploy/nginx.conf /etc/nginx/sites-available/physis3

# 启用站点
sudo ln -s /etc/nginx/sites-available/physis3 /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重载 Nginx
sudo systemctl reload nginx
```

### 配置 SSL/TLS（Let's Encrypt）

```bash
# 安装 Certbot
sudo apt install certbot python3-certbot-nginx

# 获取 SSL 证书
sudo certbot --nginx -d physis3.example.com

# 自动续期
sudo certbot renew --dry-run
```

---

## 📊 监控与日志

### 查看服务日志

```bash
# 查看所有服务日志
docker-compose logs -f

# 查看特定服务日志
docker-compose logs -f backend
docker-compose logs -f frontend

# 查看最近 100 行日志
docker-compose logs --tail=100 backend
```

### 日志文件位置

| 服务 | 日志位置 |
|------|---------|
| **前端** | /var/log/nginx/physis3-access.log |
| **后端** | docker-compose logs -f backend |
| **数据库** | /var/log/mysql/ |
| **Nginx** | /var/log/nginx/ |

### 性能监控

```bash
# 查看容器资源使用
docker stats

# 进入容器查看进程
docker-compose exec backend top
```

---

## 🔄 更新部署

### 更新应用代码

```bash
# 1. 拉取最新代码
git pull origin main

# 2. 重新构建镜像
docker-compose build

# 3. 重启服务
docker-compose up -d

# 4. 清理旧镜像（可选）
docker image prune -a
```

### 数据库迁移

```bash
# 执行数据库迁移
docker-compose exec backend alembic upgrade head
```

---

## 🛠️ 故障排查

### 常见问题

**1. 前端无法连接后端**

```bash
# 检查后端服务状态
docker-compose ps backend

# 检查后端日志
docker-compose logs backend

# 检查网络连接
docker-compose exec frontend ping backend
```

**2. WebSocket 连接失败**

```bash
# 检查 Nginx 配置
# 确保以下配置存在:
# proxy_set_header Upgrade $http_upgrade;
# proxy_set_header Connection "upgrade";
```

**3. Chrono 数据路径错误**

```bash
# 检查环境变量
docker-compose exec backend env | grep CHRONO

# 验证数据路径
ls $CHRONO_DATA_DIR
```

**4. 数据库连接失败**

```bash
# 检查 MySQL 容器状态
docker-compose ps mysql

# 测试数据库连接
docker-compose exec backend python -c "
from backend.core.database import get_db
print('Database connection:', get_db())
"
```

### 健康检查端点

| 端点 | 用途 |
|------|------|
| `/health` | 后端服务健康检查 |
| `/docs` | API 文档（Swagger） |
| `/api/v1/scenes` | 场景列表 API |

---

## 🔒 安全建议

### 生产环境安全清单

- [ ] 修改所有默认密码
- [ ] 配置防火墙（仅开放必要端口：80、443、22）
- [ ] 启用 SSL/TLS 证书
- [ ] 定期更新系统和依赖
- [ ] 配置自动备份
- [ ] 启用监控告警
- [ ] 限制容器资源（CPU、内存）
- [ ] 使用非 root 用户运行容器

### 端口说明

| 端口 | 服务 | 说明 |
|------|------|------|
| 80 | HTTP | 明文 HTTP（重定向到 HTTPS） |
| 443 | HTTPS | 加密 HTTPS |
| 5173 | Vite | 前端开发服务器（仅开发环境） |
| 8000 | API | 后端 FastAPI 服务 |
| 9000 | MinIO | 对象存储控制台 |

---

## 📞 支持与帮助

- 📖 项目文档: [CLAUDE.md](../CLAUDE.md)
- 🐛 问题报告: [GitHub Issues](https://github.com/your-repo/physis3/issues)
- 📧 邮件: physis3@example.com

---

**部署成功后访问**: http://your-server-ip

**祝您部署顺利！** 🎉
