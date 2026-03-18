#!/usr/bin/env node
/**
 * 股票综合分析脚本
 * 整合：行业新闻、公司新闻、财报数据、期权数据
 * 每天20:00执行
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

// ============ 配置 ============
const FOCUS_STOCKS = [
  // 美股关注标的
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
  // 推荐买入的美股
  { symbol: 'INTC', name: '英特尔', market: 'US', sector: '半导体', recommendation: 'BUY' },
  { symbol: 'PFE', name: '辉瑞', market: 'US', sector: '医药', recommendation: 'BUY' },
  { symbol: 'BABA', name: '阿里巴巴', market: 'US', sector: '电商/云计算', recommendation: 'BUY' },
];

const FOCUS_A_STOCKS = [
  // A股关注标的
  { symbol: '601985', name: '中国核电', market: 'CN', sector: '核电' },
  { symbol: '600900', name: '长江电力', market: 'CN', sector: '水电' },
  // 推荐买入的A股
  { symbol: '003816', name: '中国广核', market: 'CN', sector: '核电', recommendation: 'BUY' },
  { symbol: '601398', name: '工商银行', market: 'CN', sector: '银行', recommendation: 'BUY' },
  { symbol: '600886', name: '国投电力', market: 'CN', sector: '水电', recommendation: 'BUY' },
  { symbol: '000333', name: '美的集团', market: 'CN', sector: '家电', recommendation: 'BUY' },
];

const TAVILY_SCRIPT = '/Users/openclaw/.openclaw/workspace/skills/tavily-search/scripts/search.mjs';
const TUSHARE_SCRIPT = '/Users/openclaw/.openclaw/workspace/skills/tushare-finance/scripts/api_client.py';
const OUTPUT_DIR = '/Users/openclaw/.openclaw/workspace/skills/stock-daily-analysis/reports';

// ============ 工具函数 ============
function runTavilySearch(query, numResults = 3) {
  try {
    const result = execSync(`node "${TAVILY_SCRIPT}" "${query}" -n ${numResults}`, {
      encoding: 'utf-8',
      timeout: 60000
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

// ============ 数据获取 ============
async function fetchStockNews(stock) {
  const queries = [
    `${stock.symbol} ${stock.name} stock news March 2026 earnings`,
    `${stock.symbol} stock price trend March 2026 analysis`,
    `${stock.symbol} options put call ratio sentiment March 2026`,
  ];
  
  const results = [];
  for (const query of queries) {
    const result = runTavilySearch(query, 2);
    results.push({ query, result });
  }
  return results;
}

async function fetchStockPrice(stock) {
  if (stock.market === 'CN') {
    return runTushareQuote(stock.symbol);
  } else {
    return runTavilySearch(`${stock.symbol} stock price today March 2026`, 2);
  }
}

async function fetchOptionsData(stock) {
  if (stock.market === 'US') {
    return runTavilySearch(`${stock.symbol} options put call ratio IV implied volatility March 2026`, 2);
  }
  return null;
}

async function fetchSectorNews(sector) {
  return runTavilySearch(`${sector} industry news March 2026 outlook trends`, 3);
}

// ============ 分析逻辑 ============
function analyzeSentiment(newsResults, optionsData) {
  let bullishSignals = 0;
  let bearishSignals = 0;
  let neutralSignals = 0;
  
  // 简单的情绪分析逻辑
  const bullishKeywords = ['beat', 'strong', 'growth', 'buy', 'upgrade', 'undervalued', 'upside'];
  const bearishKeywords = ['miss', 'downgrade', 'sell', 'overvalued', 'risk', 'concern', 'decline'];
  
  for (const item of newsResults) {
    const text = item.result?.toLowerCase() || '';
    for (const keyword of bullishKeywords) {
      if (text.includes(keyword)) bullishSignals++;
    }
    for (const keyword of bearishKeywords) {
      if (text.includes(keyword)) bearishSignals++;
    }
  }
  
  // PCR分析
  let pcrAnalysis = '';
  if (optionsData) {
    if (optionsData.includes('PCR') || optionsData.includes('put call')) {
      const pcrMatch = optionsData.match(/PCR[:\s]+(\d+\.?\d*)/i) || 
                       optionsData.match(/put.call.ratio[:\s]+(\d+\.?\d*)/i);
      if (pcrMatch) {
        const pcr = parseFloat(pcrMatch[1]);
        if (pcr < 0.7) {
          pcrAnalysis = `PCR ${pcr} < 0.7 → 看涨情绪`;
          bullishSignals += 2;
        } else if (pcr > 1.0) {
          pcrAnalysis = `PCR ${pcr} > 1.0 → 看跌情绪`;
          bearishSignals += 2;
        } else {
          pcrAnalysis = `PCR ${pcr} → 中性`;
          neutralSignals++;
        }
      }
    }
  }
  
  // 综合判断
  let sentiment = '中性';
  let confidence = '低';
  
  if (bullishSignals > bearishSignals + 2) {
    sentiment = '看涨';
    confidence = bullishSignals > bearishSignals + 4 ? '高' : '中';
  } else if (bearishSignals > bullishSignals + 2) {
    sentiment = '看跌';
    confidence = bearishSignals > bullishSignals + 4 ? '高' : '中';
  }
  
  return {
    sentiment,
    confidence,
    bullishSignals,
    bearishSignals,
    pcrAnalysis,
    summary: `${sentiment} (信心: ${confidence}, 看涨信号: ${bullishSignals}, 看跌信号: ${bearishSignals})`
  };
}

function generateRecommendation(stock, sentiment, priceData) {
  if (stock.recommendation === 'BUY') {
    return {
      action: '买入',
      reason: '推荐买入标的',
      position: '10-15%',
      timeframe: '6-12个月'
    };
  }
  
  if (sentiment.sentiment === '看涨' && sentiment.confidence !== '低') {
    return {
      action: '持有/加仓',
      reason: sentiment.summary,
      position: '维持现有仓位',
      timeframe: '观察1-2周'
    };
  } else if (sentiment.sentiment === '看跌' && sentiment.confidence !== '低') {
    return {
      action: '减仓/观望',
      reason: sentiment.summary,
      position: '降低仓位',
      timeframe: '等待回调'
    };
  } else {
    return {
      action: '观望',
      reason: '信号不明确',
      position: '维持现有仓位',
      timeframe: '等待更明确信号'
    };
  }
}

// ============ 报告生成 ============
async function generateReport() {
  const today = formatDate();
  const reportPath = path.join(OUTPUT_DIR, `stock_analysis_${today}.md`);
  
  // 确保输出目录存在
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
  
  let report = `# 📊 股票综合分析报告
**生成时间**: ${formatDateTime()}

---

## 一、美股关注标的分析

`;

  // 美股分析
  for (const stock of FOCUS_STOCKS) {
    console.log(`分析 ${stock.symbol}...`);
    
    const newsResults = await fetchStockNews(stock);
    const priceData = await fetchStockPrice(stock);
    const optionsData = await fetchOptionsData(stock);
    const sentiment = analyzeSentiment(newsResults, optionsData);
    const recommendation = generateRecommendation(stock, sentiment, priceData);
    
    report += `### ${stock.symbol} - ${stock.name}
| 维度 | 内容 |
|------|------|
| **行业** | ${stock.sector} |
| **情绪判断** | ${sentiment.summary} |
| **期权分析** | ${sentiment.pcrAnalysis || '数据不足'} |
| **操作建议** | ${recommendation.action} |
| **建议仓位** | ${recommendation.position} |
| **推荐理由** | ${recommendation.reason} |

**新闻摘要**:
\`\`\`
${newsResults[0]?.result?.substring(0, 500) || '无数据'}...
\`\`\`

---
`;
  }

  report += `
## 二、A股关注标的分析

`;

  // A股分析
  for (const stock of FOCUS_A_STOCKS) {
    console.log(`分析 ${stock.symbol} ${stock.name}...`);
    
    const priceData = await fetchStockPrice(stock);
    const newsResults = await fetchStockNews(stock);
    const sentiment = analyzeSentiment(newsResults, null);
    const recommendation = generateRecommendation(stock, sentiment, priceData);
    
    report += `### ${stock.symbol} - ${stock.name}
| 维度 | 内容 |
|------|------|
| **行业** | ${stock.sector} |
| **情绪判断** | ${sentiment.summary} |
| **操作建议** | ${recommendation.action} |
| **建议仓位** | ${recommendation.position} |
| **推荐理由** | ${recommendation.reason} |

**行情数据**:
\`\`\`
${priceData}
\`\`\`

---
`;
  }

  report += `
## 三、行业新闻汇总

`;

  // 行业新闻
  const sectors = ['nuclear energy', 'AI semiconductor', 'electric vehicle', 'utilities data center'];
  for (const sector of sectors) {
    console.log(`获取 ${sector} 行业新闻...`);
    const sectorNews = await fetchSectorNews(sector);
    report += `### ${sector.toUpperCase()}
${sectorNews.substring(0, 800)}...

---
`;
  }

  report += `
## 四、今日推荐操作

### 🟢 推荐买入
| 代码 | 名称 | 买入价 | 目标价 | 仓位 |
|------|------|--------|--------|------|
| EXC | Exelon | $48-50 | $58 | 15-20% |
| 003816 | 中国广核 | 现价 | ¥4.50 | 15-20% |
| 601398 | 工商银行 | 现价 | ¥5.80 | 15-20% |
| INTC | 英特尔 | $20-22 | $30-35 | 5-10% |
| PFE | 辉瑞 | $22-25 | $30 | 10-15% |

### 🟡 持有观望
| 代码 | 名称 | 理由 |
|------|------|------|
| NVDA | 英伟达 | 高位震荡，等待回调 |
| CCJ | Cameco | 从高点回调，可分批建仓 |
| BABA | 阿里巴巴 | 低估值，长线持有 |

### 🔴 不建议追高
| 代码 | 名称 | 理由 |
|------|------|------|
| PLTR | Palantir | 估值过高 |
| TSLA | 特斯拉 | PE 163倍 |
| OKLO | Oklo | 波动剧烈 |

---

**⚠️ 风险提示**: 以上分析基于公开数据，不构成投资建议。股市有风险，投资需谨慎。

---
*报告生成于 ${formatDateTime()}*
`;

  // 写入报告
  fs.writeFileSync(reportPath, report, 'utf-8');
  console.log(`\n报告已保存至: ${reportPath}`);
  
  return reportPath;
}

// ============ 主函数 ============
async function main() {
  console.log('========================================');
  console.log('📊 股票综合分析 - 每日定时任务');
  console.log(`📅 执行时间: ${formatDateTime()}`);
  console.log('========================================\n');
  
  try {
    const reportPath = await generateReport();
    console.log('\n✅ 分析完成!');
    console.log(`📄 报告路径: ${reportPath}`);
  } catch (error) {
    console.error('❌ 分析失败:', error);
    process.exit(1);
  }
}

main();
