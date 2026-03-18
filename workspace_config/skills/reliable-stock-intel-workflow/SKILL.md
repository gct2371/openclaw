---
name: "reliable-stock-intel-workflow"
description: "如何构建可靠的股票情报查询与分析工作流。当用户提到股票查询、股价验证、投资分析、买卖建议、定时股票报告、A股美股数据获取、数据源可信度验证、期权数据分析等场景时触发此技能。特别适用于：用户质疑股价数据准确性、需要多数据源交叉验证、设置每日股票监控任务、分析AI电力相关标的（核电/绿电/数据中心用电）、或任何涉及'这个股价对不对'的质疑场景。"
metadata: { "openclaw": { "emoji": "📈" } }
---

# 可靠股票情报工作流

帮助用户建立可信的股票数据查询体系，避免因数据源不可靠导致的错误决策，核心原则是"数据准确性是分析的前提"。

## When to use this skill
- 当用户需要查询A股或美股实时行情并要求"数据必须准确"
- 当用户质疑某个股价数据是否正确，需要交叉验证
- 当用户要设置每日定时股票报告任务
- 当用户提到AI用电、核电、绿电等投资主题时
- 当用户要求买卖建议、仓位配置、目标价分析

## Steps

### 1. 确认数据源可信度
先用已验证的可靠数据源查询，不要盲目信任任何返回结果：
- **A股**：使用 `tushare-finance` 或 `eastmoney-stock`（东方财富API）
- **美股**：使用 `tavily-search` 搜索可信财经媒体（Bloomberg, Reuters, CNBC, WSJ, FT）
- **新闻分析**：使用 `tavily-search`，指定可信来源

为什么：不同数据源有不同的数据质量和覆盖范围，选择错误的数据源会导致完全错误的决策。

### 2. 交叉验证关键股价
对于任何股价数据，如果看起来异常（如与预期差距大、涨跌幅不合理），必须用第二个数据源验证：
```
验证流程：
1. 用主数据源查询股价
2. 如股价异常，用tavily搜索"[股票代码] stock price today"
3. 对比多个来源的价格是否一致
4. 如不一致，以财经媒体实时报道为准
```

为什么：单一数据源可能存在延迟、错误或API问题，交叉验证是确保准确性的唯一方法。

### 3. 删除不可信数据源
如果某个skill多次返回错误数据，立即删除：
```bash
# 删除不可信skill
claude skill delete finnhub-pro
claude skill delete brave-search
```

为什么：保留不可信的数据源会持续产生错误信息，影响决策质量。本任务中finnhub-pro返回CoreWeave $70（实际$81.11）、GE $168（实际$307），brave-search数据也不可信，均已删除。

### 4. 构建股票情报报告
按以下结构输出：

**A股标的**（用tushare-finance）：
- 现价、涨跌幅、成交额、换手率
- 市盈率、市净率
- 买卖建议：方向、买入价、目标价、止损价、建议仓位

**美股标的**（用tavily-search搜索可信来源）：
- 现价、涨跌幅、52周高低点
- 市盈率、市值
- 买卖建议同上

**新闻与行业分析**：
- 用tavily搜索相关行业新闻
- 指定来源：`include_domains: ["bloomberg.com", "reuters.com", "cnbc.com", "wsj.com"]`

### 5. 设置定时任务（macOS）
创建launchd定时任务实现每日自动提醒：

```bash
# 创建报告目录
mkdir -p ~/stock_reports

# 创建定时任务脚本
cat > ~/.openclaw/workspace/daily_stock_report_v2.sh << 'EOF'
#!/bin/bash
REPORT_DIR=~/stock_reports
DATE=$(date +%Y-%m-%d)
REPORT_FILE="$REPORT_DIR/stock_report_$DATE.md"

# 发送系统通知
osascript -e 'display notification "请回复「查询股票」获取今日股票情报报告" with title "📊 每日股票报告提醒" sound name "Glass"'

echo "通知已发送: $DATE" >> "$REPORT_DIR/notification.log"
EOF

chmod +x ~/.openclaw/workspace/daily_stock_report_v2.sh

# 创建launchd配置
cat > ~/Library/LaunchAgents/com.openclaw.dailystock.plist << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.openclaw.dailystock</string>
    <key>ProgramArguments</key>
    <array>
        <string>/bin/bash</string>
        <string>/Users/zhubin/.openclaw/workspace/daily_stock_report_v2.sh</string>
    </array>
    <key>StartCalendarInterval</key>
    <dict>
        <key>Hour</key>
        <integer>15</integer>
        <key>Minute</key>
        <integer>0</integer>
    </dict>
</dict>
</plist>
EOF

# 加载定时任务
launchctl load ~/Library/LaunchAgents/com.openclaw.dailystock.plist
```

为什么：launchd是macOS原生的定时任务机制，比cron更可靠，能正确处理系统休眠等场景。

## Pitfalls and solutions

### ❌ 使用finnhub-pro查询美股股价
**问题**：返回的股价严重错误，如CoreWeave报告$70实际$81.11，GE报告$168实际$307
**原因**：finnhub的实时数据覆盖不完整，部分股票数据延迟或错误
**✅ 解决**：删除finnhub-pro，改用tavily-search搜索Bloomberg/Reuters等可信财经媒体

### ❌ 使用brave-search获取股价
**问题**：搜索结果中的股价数据不可信，来源不明
**原因**：brave-search聚合的内容质量参差不齐，无法保证财经数据的准确性
**✅ 解决**：删除brave-search，所有web fetch改用tavily-search并指定可信域名

### ❌ 使用yahoo finance查询美股
**问题**：在中国大陆需要翻墙，连接失败后可能返回缓存或错误数据
**原因**：网络限制导致API不可用
**✅ 解决**：使用tavily-search搜索国际财经媒体获取实时股价

### ❌ 盲目信任API返回的股价
**问题**：直接使用API返回的股价进行分析，导致错误结论
**原因**：任何数据源都可能有bug、延迟或覆盖问题
**✅ 解决**：对关键股价进行交叉验证，特别是看起来异常的数据

### ❌ CoreWeave信息错误
**问题**：报告CoreWeave"尚未IPO"，实际已于2025年3月28日上市
**原因**：数据源信息过时，知识库未更新
**✅ 解决**：用tavily搜索"CoreWeave IPO stock symbol"获取最新信息，代码CRWV

## Key code and configuration

### 可靠数据源配置
```
A股数据源：
- tushare-finance（主要）
- eastmoney-stock（备用）

美股/新闻数据源：
- tavily-search（指定可信域名）

已删除的不可信数据源：
- finnhub-pro（股价错误）
- brave-search（数据不可信）
```

### tavily-search可信来源配置
```json
{
  "query": "TSLA stock price today",
  "include_domains": [
    "bloomberg.com",
    "reuters.com", 
    "cnbc.com",
    "wsj.com",
    "ft.com",
    "eastmoney.com",
    "10jqka.com.cn"
  ]
}
```

### 已验证股价示例（2026-03-16）
| 代码 | 名称 | 验证价格 |
|------|------|----------|
| 601985 | 中国核电 | ¥9.06 |
| 600900 | 长江电力 | ¥27.36 |
| CRWV | CoreWeave | $81.11 |
| TSLA | Tesla | ~$391 |
| VST | Vistra | $164.40 |
| CCJ | Cameco | $109.68 |
| OKLO | Oklo | $64.67 |

## Environment and prerequisites
- macOS系统（用于launchd定时任务）
- 已安装tushare-finance skill
- 已安装tavily-search skill
- 已删除finnhub-pro和brave-search

## Companion files
- `~/.openclaw/workspace/daily_stock_report_v2.sh` — 每日股票报告提醒脚本
- `~/Library/LaunchAgents/com.openclaw.dailystock.plist` — launchd定时任务配置
- `~/stock_reports/` — 每日报告存储目录