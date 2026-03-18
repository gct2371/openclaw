---
name: "xiaohongshu-publishing-workflow"
description: "小红书自动化发布工作流，包括账号登录、内容搜索、图文发布等功能。当用户提到小红书发布、小红书自动化、发布笔记、发布照片到小红书、小红书内容创作、小红书运营、或想要自动发布内容到小红书平台时触发此技能。关键词：小红书、发布笔记、图文发布、xhs、xiaohongshu、内容自动化、社交媒体发布。"
metadata: { "openclaw": { "emoji": "📕" } }
---

# 小红书自动化发布工作流

帮助你在小红书上自动发布图文笔记，包括登录认证、内容搜索、图片上传和笔记发布等完整流程。

## 何时使用此技能

- 当用户想要在小红书上发布照片或图文内容时
- 当用户需要自动化小红书内容发布流程时
- 当用户想要搜索或分析小红书内容时
- 当用户提到"发布到小红书"、"小红书笔记"等相关需求时

## 步骤

### 1. 检查 xiaohongshu-mcp 技能安装状态

```bash
skillhub list | grep xiaohongshu
```

如果未安装，执行安装：
```bash
skillhub install xiaohongshu-mcp -y
```

技能提供小红书自动化操作能力，包括发布图文/视频、搜索笔记、分析帖子详情等。

### 2. 登录小红书账号（首次必须）

```bash
cd ~/.openclaw/workspace/skills/xiaohongshu-mcp
python xhs_client.py login
```

登录后会保存 Cookie（约 4KB），后续操作无需重复登录。如果遇到服务条款弹窗，直接同意即可。

### 3. 检查登录状态

```bash
python xhs_client.py status
```

确认登录状态正常后再进行发布操作。

### 4. 准备发布内容

**目录结构建议：**
```
~/Desktop/小红书/
├── 未发布/     # 待发布的照片
└── 已发布/     # 已发布的照片（归档）
```

**工作流程：**
1. 检查未发布目录中的照片
2. 随机选择照片
3. 分析照片内容，润色标题和文案
4. 发布笔记
5. 将照片移动到已发布目录

### 5. 发布图文笔记

```bash
python xhs_client.py publish "标题" "内容" "图片URL1,图片URL2"
```

**文案注意事项：**
- 不要写"红书云"等无关内容
- 文案不要包含 `\n` 等 HTML 代码
- 标题要有吸引力，符合小红书风格
- 内容要自然流畅，避免过于机械

### 6. 其他可用命令

| 命令 | 功能 |
|------|------|
| `search <关键词>` | 搜索笔记 |
| `detail <id> <token>` | 获取笔记详情（含评论） |
| `feeds` | 获取推荐流 |

## 常见问题与解决方案

### ❌ 登录失败或 Cookie 过期
**原因：** Cookie 有效期有限，或账号被风控
**✅ 解决：** 重新执行 `python xhs_client.py login` 登录

### ❌ 发布失败
**原因：** 图片 URL 无效、内容违规、或触发风控
**✅ 解决：** 检查图片 URL 是否可访问，调整文案内容，避免敏感词汇

### ❌ MCP 服务未运行
**原因：** MCP 服务器未启动或端口被占用
**✅ 解决：** 检查 `http://localhost:18060` 是否可访问，重启 MCP 服务

### ❌ Node.js 架构不匹配
**原因：** Node 运行在 x86_64 (Rosetta 2)，但原生模块编译为 arm64
**✅ 解决：** 修改 LaunchAgent plist 指向 arm64 原生 Node：
```xml
<!-- 修改前 -->
<string>/usr/local/opt/node/bin/node</string>

<!-- 修改后 -->
<string>/Users/openclaw/.nvm/versions/node/v22.22.1/bin/node</string>
```

## 关键配置

**技能安装位置：**
```
~/.openclaw/workspace/skills/xiaohongshu-mcp/
```

**MCP 服务器地址：**
```
http://localhost:18060
```

**已注册工具数量：** 13 个

**发布示例（拙政园照片）：**
- 标题：苏州拙政园｜一步一景的江南园林之美
- 内容：漫步在拙政园，仿佛走进了一幅流动的山水画卷...

## 环境要求

- Python 3.x
- Node.js arm64 原生版本（Apple Silicon）
- 网络连接正常
- 小红书账号

## 伴生文件

- `scripts/xhs_client.py` — 小红书客户端脚本，提供登录、发布、搜索等功能
- `references/xhs-workflow.md` — 小红书发布工作流详细说明