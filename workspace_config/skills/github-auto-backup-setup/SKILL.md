---
name: "github-auto-backup-setup"
description: "如何配置定时自动备份本地文件到GitHub仓库。适用于：需要定期备份报告、配置文件、记忆数据等到GitHub；用户提到'自动上传到GitHub'、'定时备份'、'每天同步到GitHub'、'cron备份'、'GitHub自动推送'；涉及SSH密钥配置、Personal Access Token认证、定时任务设置、git自动化脚本编写等场景。即使网络暂时不通，也可完成本地配置，待网络恢复后自动执行。"
metadata: { "openclaw": { "emoji": "📤" } }
---

# GitHub自动备份配置

帮助用户设置定时自动备份本地文件到GitHub仓库，包括SSH/Token认证、备份脚本编写、cron定时任务配置。

## When to use this skill
- 用户需要定期自动备份文件到GitHub仓库
- 用户提到"每天定时上传"、"自动同步到GitHub"、"定时备份配置"
- 需要配置SSH密钥或Personal Access Token进行GitHub认证
- 需要编写自动化备份脚本并设置cron定时任务

## Steps

### 1. 确认备份源目录和目标仓库
首先确认需要备份的目录是否存在，不存在则创建。明确GitHub仓库地址（SSH或HTTPS格式）。

```bash
# 检查/创建报告目录
mkdir -p ~/trading_competition/reports/

# 确认目标仓库
# SSH格式: git@github.com:用户名/仓库名.git
# HTTPS格式: https://github.com/用户名/仓库名.git
```

### 2. 生成SSH密钥（用于GitHub认证）
SSH密钥是实现无密码推送的首选方式，比密码更安全。

```bash
# 生成ed25519密钥（比RSA更安全、更短）
ssh-keygen -t ed25519 -C "用户名@openclaw" -f ~/.ssh/id_ed25519_github -N ""

# 显示公钥，让用户添加到GitHub
cat ~/.ssh/id_ed25519_github.pub
```

用户需要将公钥添加到 https://github.com/settings/keys

### 3. 配置SSH客户端
创建SSH配置文件，指定使用哪个密钥连接GitHub。

```bash
cat >> ~/.ssh/config << 'EOF'
Host github.com
    HostName github.com
    User git
    IdentityFile ~/.ssh/id_ed25519_github
    ConnectTimeout 30
    IdentitiesOnly yes
EOF

chmod 600 ~/.ssh/config
```

**注意**：SSH配置中应使用 `ConnectTimeout` 而非 `Timeout`，后者是无效选项会导致错误。

### 4. 测试SSH连接
验证SSH密钥是否正确配置。

```bash
ssh -T git@github.com
# 成功会显示: Hi 用户名! You've successfully authenticated...
```

### 5. 如果SSH失败，改用HTTPS + Token方式
SSH可能因网络限制（如防火墙阻断22端口）而失败，此时使用HTTPS配合Personal Access Token更可靠。

```bash
# 用户需要在 https://github.com/settings/tokens 生成Token
# 勾选 repo 权限
```

### 6. 创建本地备份目录结构
组织备份内容，便于管理和追踪。

```bash
BACKUP_DIR=~/openclaw-backup
mkdir -p $BACKUP_DIR/{trading_reports,workspace_config,memory_status}
```

### 7. 编写备份脚本
创建自动化脚本，包含复制文件、git提交、推送等操作。

```bash
mkdir -p ~/.openclaw/scripts

cat > ~/.openclaw/scripts/github_backup.sh << 'EOF'
#!/bin/bash
set -e

BACKUP_DIR=~/openclaw-backup
REPO_URL="https://用户名:TOKEN@github.com/用户名/仓库名.git"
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
EOF

chmod +x ~/.openclaw/scripts/github_backup.sh
```

### 8. 设置cron定时任务
使用crontab设置定时执行，注意使用绝对路径。

```bash
# 编辑crontab
(crontab -l 2>/dev/null | grep -v "github_backup.sh"; echo "30 16 * * * $HOME/.openclaw/scripts/github_backup.sh >> $HOME/.openclaw/logs/github_backup.log 2>&1") | crontab -

# 验证定时任务
crontab -l | grep github_backup
```

### 9. 手动测试首次备份
执行一次备份验证配置是否正确。

```bash
~/.openclaw/scripts/github_backup.sh
```

## Pitfalls and solutions

### ❌ SSH配置使用 `Timeout` 选项
```ssh
Host github.com
    Timeout 30  # 无效选项，会导致错误
```
**原因**：SSH配置文件不支持 `Timeout` 关键字。

✅ **正确做法**：使用 `ConnectTimeout`
```ssh
Host github.com
    ConnectTimeout 30  # 正确的连接超时选项
```

### ❌ SSH连接GitHub超时
**原因**：网络防火墙可能阻断了22端口，或网络本身不稳定。

✅ **解决方案**：改用HTTPS + Personal Access Token方式
- HTTPS使用443端口，通常更少被阻断
- Token认证比密码更安全，且可设置权限范围和过期时间

### ❌ crontab中使用相对路径
**原因**：cron执行环境与用户shell环境不同，相对路径可能无法解析。

✅ **正确做法**：所有路径使用绝对路径
```bash
# 错误
30 16 * * * ~/.openclaw/scripts/github_backup.sh

# 正确
30 16 * * * /home/用户名/.openclaw/scripts/github_backup.sh
```

### ❌ 脚本没有错误处理
**原因**：某个命令失败会导致整个脚本中断，后续步骤无法执行。

✅ **正确做法**：使用 `set -e` 配合 `|| true` 或 `2>/dev/null || true` 处理可能失败的命令

## Key code and configuration

### 完整备份脚本
```bash
#!/bin/bash
set -e

BACKUP_DIR=~/openclaw-backup
REPO_URL="https://用户名:TOKEN@github.com/用户名/仓库名.git"
LOG_FILE=~/.openclaw/logs/github_backup.log

mkdir -p ~/.openclaw/logs
echo "=== Backup started at $(date) ===" >> $LOG_FILE

mkdir -p $BACKUP_DIR/{trading_reports,workspace_config,memory_status}

# 复制各类文件（带错误处理）
cp -r ~/trading_competition/reports/* $BACKUP_DIR/trading_reports/ 2>/dev/null || true
cp ~/.openclaw/workspace/USER.md $BACKUP_DIR/workspace_config/ 2>/dev/null || true
cp ~/.openclaw/workspace/SOUL.md $BACKUP_DIR/workspace_config/ 2>/dev/null || true
cp ~/.openclaw/workspace/MEMORY.md $BACKUP_DIR/workspace_config/ 2>/dev/null || true
cp -r ~/.openclaw/workspace/skills $BACKUP_DIR/workspace_config/ 2>/dev/null || true
cp -r ~/.openclaw/workspace/memory/* $BACKUP_DIR/memory_status/ 2>/dev/null || true

cd $BACKUP_DIR
[ ! -d ".git" ] && git clone $REPO_URL . 2>>$LOG_FILE || git init

git add .
git commit -m "Auto backup $(date +%Y-%m-%d_%H:%M)" 2>/dev/null || true
git push origin main 2>>$LOG_FILE || git push -u origin main 2>>$LOG_FILE

echo "=== Backup completed at $(date) ===" >> $LOG_FILE
```

### SSH配置文件 `~/.ssh/config`
```
Host github.com
    HostName github.com
    User git
    IdentityFile ~/.ssh/id_ed25519_github
    ConnectTimeout 30
    IdentitiesOnly yes
```

### crontab定时任务
```
30 16 * * * /home/用户名/.openclaw/scripts/github_backup.sh >> /home/用户名/.openclaw/logs/github_backup.log 2>&1
```

## Environment and prerequisites
- Git已安装
- 有GitHub账号和目标仓库的写权限
- 能够访问GitHub（SSH 22端口或HTTPS 443端口）
- 如使用Token方式，需要有 `repo` 权限的Personal Access Token

## Companion files
- `scripts/github_backup.sh` — 完整的自动备份脚本，包含文件复制、git提交和推送逻辑