#!/bin/bash
# 股票分析定时任务启动脚本
# 每天20:00执行

LOG_DIR="/Users/openclaw/.openclaw/logs"
SCRIPT_PATH="/Users/openclaw/.openclaw/workspace/skills/stock-daily-analysis/scripts/quick_analyze.mjs"
LOG_FILE="$LOG_DIR/stock_analysis.log"
ERROR_FILE="$LOG_DIR/stock_analysis_error.log"

# 确保日志目录存在
mkdir -p "$LOG_DIR"

# 添加时间戳
echo "========================================" >> "$LOG_FILE"
echo "执行时间: $(date '+%Y-%m-%d %H:%M:%S')" >> "$LOG_FILE"
echo "========================================" >> "$LOG_FILE"

# 查找node路径
NODE_PATH=""
if [ -x "/usr/local/bin/node" ]; then
    NODE_PATH="/usr/local/bin/node"
elif [ -x "/opt/homebrew/bin/node" ]; then
    NODE_PATH="/opt/homebrew/bin/node"
elif command -v node &> /dev/null; then
    NODE_PATH=$(command -v node)
else
    echo "ERROR: node not found" >> "$ERROR_FILE"
    exit 1
fi

echo "Using node: $NODE_PATH" >> "$LOG_FILE"

# 执行分析
"$NODE_PATH" "$SCRIPT_PATH" >> "$LOG_FILE" 2>> "$ERROR_FILE"

echo "执行完成" >> "$LOG_FILE"
echo "" >> "$LOG_FILE"
