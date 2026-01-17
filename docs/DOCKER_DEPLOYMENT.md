# Physis 3 - Docker 部署指南

> **最后更新**: 2026-01-09 (迭代 #32)
> **状态**: ✅ Docker 配置已完成

---

## 📋 目录

- [概述](#概述)
- [前置要求](#前置要求)
- [快速开始](#快速开始)
- [配置说明](#配置说明)
- [部署步骤](#部署步骤)
- [生产环境配置](#生产环境配置)
- [故障排查](#故障排查)

---

## 概述

Physis 3 支持 Docker 容器化部署，提供以下服务：

| 服务 | 镜像 | 端口 | 说明 |
|------|------|------|------|
| **Frontend** | nginx:1.25-alpine | 80 | React 前端应用 |
| **Backend** | python:3.10-slim | 8000 | FastAPI 后端服务 |
| **MySQL** | mysql:8.0 | 3306 | 关系型数据库 |
| **Redis** | redis:7-alpine | 6379 | 缓存和会话存储 |
| **MinIO** | minio/minio:latest | 9000, 9001 | 对象存储（S3 兼容） |

---

## 前置要求

### 系统要求

- **操作系统**: Linux, macOS, Windows
- **Docker**: >= 20.10.0
- **Docker Compose**: >= 2.0.0

### 安装 Docker

**Linux (Ubuntu/Debian)**:
```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
```

**macOS**:
```bash
brew install --cask docker
```

**Windows**:
下载并安装 [Docker Desktop](https://www.docker.com/products/docker-desktop/)

### 验证安装

```bash
docker --version
docker compose version
```

---

## 快速开始

### 1. 克隆仓库

```bash
git clone https://github.com/your-org/physis3.git
cd physis3
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件，修改必要的配置
```

### 3. 启动服务

```bash
# 构建并启动所有服务
docker compose up -d

# 查看日志
docker compose logs -f

# 查看服务状态
docker compose ps
```

### 4. 访问应用

- **前端**: http://localhost:80
- **后端 API**: http://localhost:8000
- **API 文档**: http://localhost:8000/docs
- **MinIO 控制台**: http://localhost:9001

---

## 配置说明

### 环境变量

编辑 `.env` 文件：

```bash
# ===== Database =====
MYSQL_ROOT_PASSWORD=your_secure_root_password
MYSQL_DATABASE=physis3
MYSQL_USER=physis3
MYSQL_PASSWORD=your_secure_password

# ===== Redis =====
REDIS_PORT=6379

# ===== MinIO =====
MINIO_ROOT_USER=minioadmin
MINIO_ROOT_PASSWORD=your_secure_minio_password

# ===== Backend =====
BACKEND_PORT=8000

# ===== Frontend =====
FRONTEND_PORT=80
VITE_API_BASE_URL=/api/v1
VITE_WS_BASE_URL=ws://localhost:8000/ws
```

### 端口映射

默认端口配置：

| 服务 | 容器内端口 | 主机端口 | 说明 |
|------|-----------|---------|------|
| Frontend | 80 | 80 | HTTP 服务 |
| Backend | 8000 | 8000 | API 服务 |
| MySQL | 3306 | 3306 | 数据库 |
| Redis | 6379 | 6379 | 缓存 |
| MinIO API | 9000 | 9000 | 对象存储 API |
| MinIO Console | 9001 | 9001 | Web 控制台 |

如需修改端口，编辑 `.env` 文件或 `docker-compose.yml`：

```yaml
services:
  frontend:
    ports:
      - "8080:80"  # 将前端端口改为 8080
```

---

## 部署步骤

### 开发环境

```bash
# 1. 启动所有服务
docker compose up -d

# 2. 查看日志
docker compose logs -f backend

# 3. 停止服务
docker compose down

# 4. 重启服务
docker compose restart
```

### 生产环境

#### 1. 使用生产配置

```bash
# 创建生产环境配置
cp .env.example .env.production
# 编辑生产环境配置
```

#### 2. 构建生产镜像

```bash
# 构建所有服务
docker compose -f docker-compose.yml build

# 仅构建前端
docker compose build frontend

# 仅构建后端
docker compose build backend
```

#### 3. 启动生产服务

```bash
# 使用生产配置启动
docker compose --env-file .env.production up -d

# 查看服务状态
docker compose ps
```

#### 4. 健康检查

```bash
# 检查前端健康状态
curl http://localhost/health

# 检查后端健康状态
curl http://localhost:8000/health

# 检查数据库连接
docker compose exec mysql mysqladmin ping -h localhost
```

---

## 生产环境配置

### 使用反向代理 (Nginx)

```nginx
# /etc/nginx/conf.d/physis3.conf
upstream physis3_backend {
    server localhost:8000;
}

server {
    listen 80;
    server_name your-domain.com;

    # 前端静态文件
    location / {
        proxy_pass http://localhost:80;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # 后端 API
    location /api/ {
        proxy_pass http://physis3_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # WebSocket
    location /ws/ {
        proxy_pass http://physis3_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

### SSL/TLS 配置

使用 Let's Encrypt 获取免费证书：

```bash
# 安装 certbot
sudo apt-get install certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d your-domain.com

# 自动续期
sudo certbot renew --dry-run
```

### 数据持久化

Docker Compose 已配置以下卷：

```yaml
volumes:
  mysql_data:     # MySQL 数据
  redis_data:     # Redis 持久化
  minio_data:     # MinIO 对象存储
```

备份数据：

```bash
# 备份 MySQL
docker compose exec mysql mysqldump -u root -p physis3 > backup.sql

# 备份 MinIO
docker cp physis3-minio:/data ./minio_backup
```

---

## 故障排查

### 常见问题

#### 1. 端口冲突

**错误**: `Bind for 0.0.0.0:3306 failed: port is already allocated`

**解决方案**:
```bash
# 查看占用端口的进程
sudo lsof -i :3306

# 停止占用端口的进程或修改 docker-compose.yml 中的端口映射
```

#### 2. 容器启动失败

**错误**: `Container exited with code 1`

**解决方案**:
```bash
# 查看容器日志
docker compose logs backend

# 进入容器调试
docker compose exec backend bash

# 检查健康状态
docker compose ps
```

#### 3. 数据库连接失败

**错误**: `Can't connect to MySQL server on 'mysql'`

**解决方案**:
```bash
# 等待 MySQL 完全启动
docker compose logs -f mysql

# 检查 MySQL 健康状态
docker compose exec mysql mysqladmin ping -h localhost

# 重启后端服务
docker compose restart backend
```

#### 4. 前端无法访问后端

**错误**: `Network error` 或 `CORS error`

**解决方案**:
```bash
# 检查后端服务是否运行
docker compose ps

# 检查网络连接
docker network inspect physis3_physis3-network

# 检查 CORS 配置
docker compose exec backend env | grep CORS
```

### 日志查看

```bash
# 查看所有服务日志
docker compose logs

# 查看特定服务日志
docker compose logs backend

# 实时跟踪日志
docker compose logs -f frontend

# 查看最近 100 行日志
docker compose logs --tail=100 backend
```

### 性能监控

```bash
# 查看容器资源使用
docker stats

# 查看特定容器资源
docker stats physis3-backend physis3-frontend

# 查看容器详细信息
docker inspect physis3-backend
```

---

## 维护命令

### 服务管理

```bash
# 启动所有服务
docker compose up -d

# 停止所有服务
docker compose down

# 重启特定服务
docker compose restart backend

# 重新构建并启动
docker compose up -d --build

# 删除所有卷（⚠️ 危险操作）
docker compose down -v
```

### 数据管理

```bash
# 进入 MySQL 容器
docker compose exec mysql mysql -u root -p

# 进入 Redis 容器
docker compose exec redis redis-cli

# 备份所有数据
docker run --rm --volumes-from physis3-mysql -v $(pwd):/backup ubuntu tar cvf /backup/mysql-backup.tar /var/lib/mysql

# 恢复数据
docker run --rm --volumes-from physis3-mysql -v $(pwd):/backup ubuntu bash -c "cd / && tar xvf /backup/mysql-backup.tar"
```

### 更新部署

```bash
# 拉取最新代码
git pull origin main

# 重新构建镜像
docker compose build

# 重启服务
docker compose up -d

# 清理旧镜像
docker image prune -a
```

---

## 安全建议

1. **修改默认密码**: 生产环境必须修改所有默认密码
2. **限制网络访问**: 使用防火墙限制容器间通信
3. **启用 SSL/TLS**: 生产环境必须使用 HTTPS
4. **定期更新**: 定期更新 Docker 镜像和依赖
5. **监控日志**: 设置日志监控和告警
6. **备份策略**: 制定定期备份计划

---

## 参考资源

- [Docker 官方文档](https://docs.docker.com/)
- [Docker Compose 文档](https://docs.docker.com/compose/)
- [Nginx 配置指南](https://nginx.org/en/docs/)
- [Let's Encrypt 证书](https://letsencrypt.org/)

---

*本文档由 Physis 3 团队维护*
*最后更新: 2026-01-09 (迭代 #32)*
