#!/bin/bash
# GitHub自动备份完整配置脚本
# 包含：SSH密钥生成、SSH配置、备份脚本创建、cron定时任务设置

set -e

echo "=== GitHub自动备份配置开始 ==="

# 1. 生成SSH密钥（ed25519比RSA更安全、更短）
if [ ! -f ~/.ssh/id_ed25519_github ]; then
    ssh-keygen -t ed25519 -C "$USER@openclaw" -f ~/.ssh/id_ed25519_github -N ""
    echo "✅ SSH密钥已生成"
    echo "请将以下公钥添加到 https://github.com/settings/keys ："
    cat ~/.ssh/id_ed25519_github.pub
else
    echo "✅ SSH密钥已存在"
fi

# 2. 配置SSH客户端（注意：使用ConnectTimeout而非Timeout）
if ! grep -q "Host github.com" ~/.ssh/config 2>/dev/null; then
    mkdir -p ~/.ssh
    cat >> ~/.ssh/config << 'EOF'
Host github.com
    HostName github.com
    User git
    IdentityFile ~/.ssh/id_ed25519_github
    ConnectTimeout 30
    IdentitiesOnly yes
EOF
    chmod 600 ~/.ssh/config
    echo "✅ SSH配置已添加"
else
    echo "✅ SSH配置已存在"
fi

# 3. 创建备份脚本目录
mkdir -p ~/.openclaw/scripts
mkdir -p ~/.openclaw/logs
mkdir -p ~/openclaw-backup/{trading_reports,workspace_config,memory_status}
echo "✅ 目录结构已创建"

# 4. 设置cron定时任务（每天16:30执行）
if ! crontab -l 2>/dev/null | grep -q "github_backup.sh"; then
    (crontab -l 2>/dev/null | grep -v "github_backup.sh"; echo "30 16 * * * $HOME/.openclaw/scripts/github_backup.sh >> $HOME/.openclaw/logs/github_backup.log 2>&1") | crontab -
    echo "✅ Cron定时任务已设置（每天16:30执行）"
else
    echo "✅ Cron定时任务已存在"
fi

echo ""
echo "=== 配置完成 ==="
echo "下一步："
echo "1. 将公钥添加到GitHub: https://github.com/settings/keys"
echo "2. 或生成Token: https://github.com/settings/tokens (勾选repo权限)"
echo "3. 设置环境变量: export GITHUB_TOKEN=your_token"
echo "4. 手动测试: ~/.openclaw/scripts/github_backup.sh"
