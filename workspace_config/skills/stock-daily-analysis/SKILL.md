# Stock Daily Analysis Skill

## 功能
每日股票综合分析，整合：
- 📰 行业新闻
- 📰 公司新闻  
- 📈 财报数据
- 📊 期权数据（Put/Call Ratio, IV）

## 关注标的

### 美股
| 代码 | 名称 | 行业 |
|------|------|------|
| TSLA | 特斯拉 | 电动车/AI |
| NVDA | 英伟达 | AI芯片 |
| EXC | Exelon | 核电/公用事业 |
| CEG | Constellation | 核电 |
| NEE | NextEra | 清洁能源 |
| CRWV | CoreWeave | AI云计算 |
| VST | Vistra | 核电/电力 |
| PLTR | Palantir | AI软件 |
| CCJ | Cameco | 铀矿/核电 |
| OKLO | Oklo | 核电SMR |

### A股
| 代码 | 名称 | 行业 |
|------|------|------|
| 601985 | 中国核电 | 核电 |
| 600900 | 长江电力 | 水电 |

### 推荐买入标的
| 代码 | 名称 | 市场 | 行业 |
|------|------|------|------|
| EXC | Exelon | US | 核电 |
| 003816 | 中国广核 | CN | 核电 |
| 601398 | 工商银行 | CN | 银行 |
| INTC | 英特尔 | US | 半导体 |
| PFE | 辉瑞 | US | 医药 |
| BABA | 阿里巴巴 | US | 电商/云计算 |

## 定时任务
- **执行时间**: 每天 20:00
- **输出路径**: `/Users/openclaw/.openclaw/workspace/skills/stock-daily-analysis/reports/`

## 使用方法
```bash
# 手动执行
node /Users/openclaw/.openclaw/workspace/skills/stock-daily-analysis/scripts/analyze.mjs

# 查看今日报告
cat /Users/openclaw/.openclaw/workspace/skills/stock-daily-analysis/reports/stock_analysis_$(date +%Y-%m-%d).md
```

## 数据来源
- Tavily Search: 新闻、股价、期权数据
- Tushare: A股行情数据
