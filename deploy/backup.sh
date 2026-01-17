#!/bin/bash
# Physis 3 数据库备份脚本
#
# 用途: 备份 MySQL 数据库和 MinIO 对象存储
# 使用: ./backup.sh
# 定时任务: 添加到 crontab -e (每天凌晨 2 点执行)
#   0 2 * * * /opt/physis3/deploy/backup.sh

set -e

# ================================
# 配置
# ================================

# 备份目录
BACKUP_BASE_DIR="/backups/physis3"
BACKUP_DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="$BACKUP_BASE_DIR/$BACKUP_DATE"

# 保留天数
RETENTION_DAYS=30

# 数据库配置（从环境变量读取）
MYSQL_HOST="${MYSQL_HOST:-localhost}"
MYSQL_PORT="${MYSQL_PORT:-3306}"
MYSQL_USER="${MYSQL_USER:-physis3_user}"
MYSQL_PASSWORD="${MYSQL_PASSWORD}"
MYSQL_DATABASE="${MYSQL_DATABASE:-physis3}"

# MinIO 配置
MINIO_ENDPOINT="${MINIO_ENDPOINT:-localhost:9000}"
MINIO_ACCESS_KEY="${MINIO_ACCESS_KEY:-minioadmin}"
MINIO_SECRET_KEY="${MINIO_SECRET_KEY:-minioadmin}"
MINIO_BUCKET="${MINIO_BUCKET:-physis3-data}"

# 日志文件
LOG_FILE="/var/log/physis3/backup.log"
mkdir -p "$(dirname "$LOG_FILE")"

# ================================
# 函数
# ================================

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

error_exit() {
    log "ERROR: $1"
    exit 1
}

create_backup_dir() {
    log "创建备份目录: $BACKUP_DIR"
    mkdir -p "$BACKUP_DIR"
    mkdir -p "$BACKUP_DIR/mysql"
    mkdir -p "$BACKUP_DIR/minio"
}

backup_mysql() {
    log "开始备份 MySQL 数据库..."

    local backup_file="$BACKUP_DIR/mysql/physis3_$BACKUP_DATE.sql.gz"

    docker-compose exec -T mysql mysqldump \
        -h"$MYSQL_HOST" \
        -P"$MYSQL_PORT" \
        -u"$MYSQL_USER" \
        -p"$MYSQL_PASSWORD" \
        "$MYSQL_DATABASE" | gzip > "$backup_file"

    log "MySQL 备份完成: $backup_file"
    log "备份大小: $(du -h "$backup_file" | cut -f1)"
}

backup_minio() {
    log "开始备份 MinIO 数据..."

    local backup_file="$BACKUP_DIR/minio/physis3-minio_$BACKUP_DATE.tar.gz"

    # 使用 mc 客户端备份 MinIO
    # 需要先安装 mc (MinIO Client)
    if command -v mc &> /dev/null; then
        # 配置 mc 别名
        mc alias set minio http://"$MINIO_ENDPOINT" "$MINIO_ACCESS_KEY" "$MINIO_SECRET_KEY" || true

        # 同步整个存储桶到本地
        mc mirror minio/"$MINIO_BUCKET" "$BACKUP_DIR/minio/" || true

        # 打包备份
        tar -czf "$backup_file" -C "$BACKUP_DIR/minio" .

        # 清理临时文件
        rm -rf "$BACKUP_DIR/minio/"*

        log "MinIO 备份完成: $backup_file"
        log "备份大小: $(du -h "$backup_file" | cut -f1)"
    else
        log "WARNING: mc 客户端未安装，跳过 MinIO 备份"
        log "安装 mc: wget https://dl.min.io/client/mc/release/linux-amd64/mc && chmod +x mc && sudo mv mc /usr/local/bin/"
    fi
}

cleanup_old_backups() {
    log "清理 $RETENTION_DAYS 天前的旧备份..."

    find "$BACKUP_BASE_DIR" -type d -mtime +$RETENTION_DAYS -exec rm -rf {} \;

    log "旧备份清理完成"
}

send_notification() {
    local status=$1
    local message=$2

    log "备份$status: $message"

    # 如果配置了通知服务（如钉钉、企业微信），可以在这里发送通知
    # 示例: curl -X POST "https://oapi.dingtalk.com/robot/send?access_token=xxx" \
    #   -H 'Content-Type: application/json' \
    #   -d "{\"msgtype\": \"text\", \"text\": {\"content\": \"$message\"}}"
}

# ================================
# 主流程
# ================================

main() {
    log "======================================"
    log "Physis 3 数据库备份开始"
    log "======================================"

    # 检查 Docker 服务
    if ! docker-compose ps &> /dev/null; then
        error_exit "Docker Compose 服务未运行，请先启动服务"
    fi

    # 创建备份目录
    create_backup_dir

    # 备份 MySQL
    if backup_mysql; then
        send_notification "成功" "MySQL 数据库备份成功"
    else
        send_notification "失败" "MySQL 数据库备份失败"
        error_exit "MySQL 备份失败"
    fi

    # 备份 MinIO
    if backup_minio; then
        send_notification "成功" "MinIO 对象存储备份成功"
    else
        send_notification "警告" "MinIO 对象存储备份失败（非致命）"
    fi

    # 清理旧备份
    cleanup_old_backups

    log "======================================"
    log "备份完成！"
    log "备份目录: $BACKUP_DIR"
    log "======================================"
}

# 执行备份
main
