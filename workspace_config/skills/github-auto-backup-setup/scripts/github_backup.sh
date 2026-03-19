#!/bin/bash
set -e

# GitHub自动备份脚本
# 备份交易报告、workspace配置、memory状态到GitHub

BACKUP_DIR=~/openclaw-backup
# 使用HTTPS + Token方式（比SSH更可靠，避免防火墙阻断22端口）
REPO_URL="https://gct2371:${GITHUB_TOKEN}@github.com/gct2371/openclaw.git"
LOG_FILE=~/.openclaw/logs/github_backup.log

# 确保日志目录存在
mkdir -p ~/.openclaw/logs

# 记录开始时间
echo "=== Backup started at $(date) ===" >> $LOG_FILE

# 创建备份目录结构
mkdir -p $BACKUP_DIR/{trading_reports,workspace_config,memory_status}

# 复制交易报告
if [ -d ~/trading_competition/reports ]; then
    cp -r ~/trading_competition/reports/* $BACKUP_DIR/trading_reports/ 2>/dev/null || true
fi

# 复制workspace配置
cp ~/.openclaw/workspace/USER.md $BACKUP_DIR/workspace_config/ 2>/dev/null || true
cp ~/.openclaw/workspace/SOUL.md $BACKUP_DIR/workspace_config/ 2>/dev/null || true
cp ~/.openclaw/workspace/MEMORY.md $BACKUP_DIR/workspace_config/ 2>/dev/null || true
cp -r ~/.openclaw/workspace/skills $BACKUP_DIR/workspace_config/ 2>/dev/null || true

# 复制memory状态
if [ -d ~/.openclaw/workspace/memory ]; then
    cp -r ~/.openclaw/workspace/memory/* $BACKUP_DIR/memory_status/ 2>/dev/null || true
fi

# Git操作
cd $BACKUP_DIR

# 首次克隆或后续拉取
if [ ! -d ".git" ]; then
    git clone $REPO_URL . 2>>$LOG_FILE || git init
fi

git add .
git commit -m "Auto backup $(date +%Y-%m-%d_%H:%M)" 2>/dev/null || echo "No changes to commit" >> $LOG_FILE
git push origin main 2>>$LOG_FILE || git push -u origin main 2>>$LOG_FILE

echo "=== Backup completed at $(date) ===" >> $LOG_FILE
