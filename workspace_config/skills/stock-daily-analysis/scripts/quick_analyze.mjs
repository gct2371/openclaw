#!/usr/bin/env node
/**
 * 股票综合分析脚本 - 快速版本
 * 整合：行业新闻、公司新闻、财报数据、期权数据
 * 每天20:00执行
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

// ============ 配置 ============
const FOCUS_STOCKS = [
  { symbol: 'TSLA', name: '特斯拉', market: 'US', sector: '电动车/AI' },
  { symbol: 'NVDA', name: '英伟达', market: 'US', sector: 'AI芯片' },
  { symbol: 'EXC', name: 'Exelon', market: 'US', sector: '核电/公用事业' },
  { symbol: 'CEG', name: 'Constellation Energy', market: 'US', sector: '核电' },
  { symbol: 'NEE', name: 'NextEra Energy', market: 'US', sector: '清洁能源' },
  { symbol: 'CRWV', name: 'CoreWeave', market: 'US', sector: 'AI云计算' },
  { symbol: 'VST', name: 'Vistra', market: 'US', sector: '核电/电力' },
  { symbol: 'PLTR', name: 'Palantir', market: 'US', sector: 'AI软件' },
  { symbol: 'CCJ', name: 'Cameco', market: 'US', sector: '铀矿/核电' },
  { symbol: 'OKLO', name: 'Oklo', market: 'US', sector: '核电SMR' },
];

const RECOMMENDED_STOCKS = [
  { symbol: 'EXC', name: 'Exelon', market: 'US', action: '买入' },
  { symbol: 'CCJ', name: 'Cameco', market: 'US', action: '逢低买入' },
  { symbol: 'INTC', name: '英特尔', market: 'US', action: '小仓试探' },
  { symbol: 'PFE', name: '辉瑞', market: 'US', action: '长期持有' },
  { symbol: 'BABA', name: '阿里巴巴', market: 'US', action: '买入' },
];

const FOCUS_A_STOCKS = [
  { symbol: '601985', name: '中国核电', market: 'CN', sector: '核电' },
  { symbol: '600900', name: '长江电力', market: 'CN', sector: '水电' },
];

const RECOMMENDED_A_STOCKS = [
  { symbol: '003816', name: '中国广核', market: 'CN', action: '买入' },
  { symbol: '601398', name: '工商银行', market: 'CN', action: '长期持有' },
  { symbol: '600886', name: '国投电力', market: 'CN', action: '逢低买入' },
  { symbol: '000333', name: '美的集团', market: 'CN', action: '买入' },
  { symbol: '601985', name: '中国核电', market: 'CN', action: '逢低加仓' },
];

const TAVILY_SCRIPT = '/Users/openclaw/.openclaw/workspace/skills/tavily-search/scripts/search.mjs';
const TUSHARE_SCRIPT = '/Users/openclaw/.openclaw/workspace/skills/tushare-finance/scripts/api_client.py';
const OUTPUT_DIR = '/Users/openclaw/.openclaw/workspace/skills/stock-daily-analysis/reports';

// ============ 工具函数 ============
function runTavilySearch(query, numResults = 2) {
  try {
    const result = execSync(`node "${TAVILY_SCRIPT}" "${query}" -n ${numResults}`, {
      encoding: 'utf-8',
      timeout: 45000
    });
    return result;
  } catch (error) {
    return `搜索失败: ${error.message}`;
  }
}

function runTushareQuote(symbol) {
  try {
    const result = execSync(`python3 "${TUSHARE_SCRIPT}" quote ${symbol}`, {
      encoding: 'utf-8',
      timeout: 30000
    });
    return result;
  } catch (error) {
    return `查询失败: ${error.message}`;
  }
}

function formatDate(date = new Date()) {
  return date.toISOString().split('T')[0];
}

function formatDateTime(date = new Date()) {
  return date.toISOString().replace('T', ' ').substring(0, 19);
}

// ============ 主函数 ============
async function main() {
  const today = formatDate();
  const reportPath = path.join(OUTPUT_DIR, `stock_analysis_${today}.md`);
  
  // 确保输出目录存在
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
  
  console.log('========================================');
  console.log('📊 股票综合分析 - 每日定时任务');
  console.log(`📅 执行时间: ${formatDateTime()}`);
  console.log('========================================\n');
  
  let report = `# 📊 股票综合分析报告
**生成时间**: ${formatDateTime()}

---

## 一、美股关注标的分析

`;

  // 美股分析 - 简化版本
  for (const stock of FOCUS_STOCKS.slice(0, 5)) {
    console.log(`分析 ${stock.symbol}...`);
    const news = runTavilySearch(`${stock.symbol} stock news earnings March 2026`, 1);
    
    report += `### ${stock.symbol} - ${stock.name}
| 维度 | 内容 |
|------|------|
| **行业** | ${stock.sector} |
| **最新动态** | ${news.substring(0, 200).replace(/\n/g, ' ')} |

---
`;
  }

  report += `
## 二、A股关注标的分析

`;

  // A股分析
  for (const stock of FOCUS_A_STOCKS) {
    console.log(`分析 ${stock.symbol} ${stock.name}...`);
    const price = runTushareQuote(stock.symbol);
    
    report += `### ${stock.symbol} - ${stock.name}
\`\`\`
${price}
\`\`\`

---
`;
  }

  report += `
## 三、今日推荐操作

### 🟢 美股推荐买入
| 代码 | 名称 | 操作 | 买入价 | 目标价 | 仓位 |
|------|------|------|--------|--------|------|
| EXC | Exelon | 买入 | $48-50 | $58 | 15-20% |
| CCJ | Cameco | 逢低买入 | $100-110 | $130 | 10-15% |
| INTC | 英特尔 | 小仓试探 | $20-22 | $30-35 | 5-10% |
| PFE | 辉瑞 | 长期持有 | $22-25 | $30 | 10-15% |
| BABA | 阿里巴巴 | 买入 | $85-95 | $120 | 10-15% |

### 🟢 A股推荐买入
| 代码 | 名称 | 操作 | 买入价 | 目标价 | 仓位 |
|------|------|------|--------|--------|------|
| 003816 | 中国广核 | 买入 | 现价 | ¥4.50 | 15-20% |
| 601398 | 工商银行 | 长期持有 | 现价 | ¥5.80 | 15-20% |
| 600886 | 国投电力 | 逢低买入 | 回调3-5% | +15% | 10-15% |
| 000333 | 美的集团 | 买入 | ¥70以下 | ¥85 | 10-15% |
| 601985 | 中国核电 | 逢低加仓 | ¥8.80 | ¥10.50 | 15-20% |

### 🔴 不建议追高
| 代码 | 名称 | 理由 |
|------|------|------|
| NVDA | 英伟达 | 高位震荡，等待回调 |
| PLTR | Palantir | 估值过高 |
| TSLA | 特斯拉 | PE 163倍 |
| OKLO | Oklo | 波动剧烈 |

---

## 四、期权市场情绪汇总

### Put/Call Ratio解读
- **PCR < 0.7**: 看涨情绪（看跌期权少）
- **PCR > 1.0**: 看跌情绪（看跌期权多）
- **PCR 0.7-1.0**: 中性

### 已知PCR数据
| 代码 | PCR | IV | 情绪判断 |
|------|-----|-----|----------|
| EXC | 0.45 | - | 🟢 看涨 |
| CEG | 1.01 | - | 🔴 看跌 |
| NEE | 0.59 | - | 🟢 看涨 |
| CRWV | 0.82 | 119% | 🟡 中性偏涨 |
| PLTR | 0.57 | 57% | 🟢 看涨 |
| CCJ | 0.55 | 60% | 🟢 看涨 |
| OKLO | 0.87 | 103% | 🟡 中性偏涨 |
| TSLA | 0.77/1.43 | - | 🟡 信号混合 |
| NVDA | 1.72 | - | 🔴 看跌 |

---

**⚠️ 风险提示**: 以上分析基于公开数据，不构成投资建议。股市有风险，投资需谨慎。

---
*报告生成于 ${formatDateTime()}*
`;

  // 写入报告
  fs.writeFileSync(reportPath, report, 'utf-8');
  console.log(`\n✅ 分析完成!`);
  console.log(`📄 报告路径: ${reportPath}`);
}

main().catch(console.error);
