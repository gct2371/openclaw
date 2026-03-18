---
name: "scheduled-task-setup-troubleshooting"
description: "macOS定时任务设置与故障排查指南。当用户提到定时任务、定时执行、cron、crontab、launchd、plist、每天/每周执行、自动化脚本、后台任务、计划任务、schedule、scheduled task等关键词时触发。特别适用于Node.js脚本的定时执行场景，以及定时任务不执行、执行失败等问题的排查。"
metadata: { "openclaw": { "emoji": "⏰" } }
---

# macOS定时任务设置与故障排查

帮助你在macOS上可靠地设置定时任务，并快速排查定时任务不执行的问题。

## When to use this skill
- 当用户需要设置每日/每周定时执行的脚本或任务时
- 当定时任务已设置但未按时执行，需要排查原因时
- 当需要在macOS上配置Node.js脚本的定时运行时
- 当launchd或crontab配置出现问题需要调试时

## Steps

### 1. 选择定时任务方案

macOS有两种主要方案：
- **launchd**：苹果推荐，功能强大，支持复杂条件触发
- **crontab**：传统Unix方案，简单直接，兼容性好

建议：重要任务同时配置两种方案互为备份。

### 2. 创建启动脚本

创建一个bash启动脚本，封装Node.js脚本的执行逻辑：

```bash
#!/bin/bash
# run_daily.sh

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
WORK_DIR="$(dirname "$SCRIPT_DIR")"

# 日志文件
LOG_FILE="$WORK_DIR/logs/stock_analysis.log"
mkdir -p "$(dirname "$LOG_FILE")"

# 记录开始时间
echo "=== $(date '+%Y-%m-%d %H:%M:%S') 开始执行 ===" >> "$LOG_FILE"

# 切换到工作目录
cd "$WORK_DIR" || exit 1

# 查找node路径（兼容不同安装方式）
if [ -f "/opt/homebrew/bin/node" ]; then
    NODE_PATH="/opt/homebrew/bin/node"
elif [ -f "/usr/local/bin/node" ]; then
    NODE_PATH="/usr/local/bin/node"
elif command -v node &> /dev/null; then
    NODE_PATH="$(command -v node)"
else
    echo "错误: 找不到node" >> "$LOG_FILE"
    exit 1
fi

# 执行脚本
"$NODE_PATH" "$SCRIPT_DIR/quick_analyze.mjs" >> "$LOG_FILE" 2>&1

echo "=== $(date '+%Y-%m-%d %H:%M:%S') 执行完成 ===" >> "$LOG_FILE"
```

**为什么这样做**：launchd和crontab的环境变量与用户登录环境不同，直接调用node可能找不到命令。通过脚本动态检测node路径可以避免这个问题。

### 3. 配置Crontab（推荐作为备份方案）

```bash
# 编辑crontab
crontab -e

# 添加定时任务（每天20:00执行）
0 20 * * * /bin/bash /path/to/scripts/run_daily.sh
```

验证crontab是否生效：
```bash
crontab -l
```

### 4. 配置Launchd（macOS原生方案）

创建plist文件 `~/Library/LaunchAgents/com.openclaw.stock-analysis.plist`：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.openclaw.stock-analysis</string>
    <key>ProgramArguments</key>
    <array>
        <string>/bin/bash</string>
        <string>/Users/openclaw/.openclaw/workspace/skills/stock-daily-analysis/scripts/run_daily.sh</string>
    </array>
    <key>StartCalendarInterval</key>
    <dict>
        <key>Hour</key>
        <integer>20</integer>
        <key>Minute</key>
        <integer>0</integer>
    </dict>
    <key>StandardOutPath</key>
    <string>/Users/openclaw/.openclaw/workspace/skills/stock-daily-analysis/logs/launchd.log</string>
    <key>StandardErrorPath</key>
    <string>/Users/openclaw/.openclaw/workspace/skills/stock-daily-analysis/logs/launchd_error.log</string>
    <key>WorkingDirectory</key>
    <string>/Users/openclaw/.openclaw/workspace/skills/stock-daily-analysis</string>
</dict>
</plist>
```

加载launchd任务：
```bash
launchctl load ~/Library/LaunchAgents/com.openclaw.stock-analysis.plist
```

### 5. 故障排查步骤

当定时任务未执行时，按以下顺序排查：

**检查launchd状态**：
```bash
launchctl list | grep stock-analysis
```

**查看launchd错误日志**：
```bash
cat ~/Library/LaunchAgents/com.openclaw.stock-analysis.plist
# 查看StandardErrorPath指定的日志文件
```

**手动测试脚本**：
```bash
/bin/bash /path/to/scripts/run_daily.sh
```

**检查crontab是否生效**：
```bash
crontab -l
```

## Pitfalls and solutions

❌ **直接在plist中写`node`命令** → launchd环境不继承用户PATH，找不到node命令 → ✅ 在启动脚本中动态检测node完整路径

❌ **假设环境变量可用** → launchd/crontab默认只有最小环境变量 → ✅ 在脚本中显式设置所需环境变量，或使用完整路径

❌ **只配置一种定时方案** → 单点故障风险 → ✅ 同时配置crontab和launchd互为备份

❌ **不记录日志** → 任务失败时无法排查 → ✅ 配置StandardOutPath和StandardErrorPath，脚本内部也记录日志

❌ **plist语法错误** → launchctl load失败但不报错 → ✅ 使用`plutil -lint`验证plist语法

## Key code and configuration

**验证plist语法**：
```bash
plutil -lint ~/Library/LaunchAgents/com.openclaw.stock-analysis.plist
```

**卸载并重新加载launchd任务**：
```bash
launchctl unload ~/Library/LaunchAgents/com.openclaw.stock-analysis.plist
launchctl load ~/Library/LaunchAgents/com.openclaw.stock-analysis.plist
```

**立即测试launchd任务**（不等待定时触发）：
```bash
launchctl start com.openclaw.stock-analysis
```

**查看最近系统日志（排查launchd问题）**：
```bash
log show --predicate 'subsystem == "com.apple.launchd"' --last 1h
```

## Environment and prerequisites

- macOS操作系统
- Node.js已安装（通过Homebrew或官方安装包）
- 脚本需要有执行权限：`chmod +x scripts/run_daily.sh`
- LaunchAgents目录需存在：`mkdir -p ~/Library/LaunchAgents`

## Companion files

- `scripts/run_daily.sh` — 定时任务启动脚本，包含node路径检测和日志记录
- `scripts/quick_analyze.mjs` — 实际执行的Node.js分析脚本
- `LaunchAgents/com.openclaw.stock-analysis.plist` — launchd配置文件模板