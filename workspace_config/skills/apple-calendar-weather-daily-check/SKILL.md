---
name: "apple-calendar-weather-daily-check"
description: "查询Apple Calendar日程并获取天气穿衣建议的日常助手。当用户询问明天的日程、日历安排、天气情况、穿衣建议、出行准备，或提到'明天有什么事'、'明天天气怎么样'、'明天穿什么'、'查看日历'、'我的行程'、'日程提醒'等需求时触发此技能。支持获取日程的主题、时间、地点、要求、相关人员，并结合天气给出穿衣建议。即使节点显示未连接，只要在本地运行环境也可直接访问日历。"
metadata: { "openclaw": { "emoji": "📅" } }
---

# Apple Calendar日程查询与天气穿衣建议

帮助用户快速了解明天的日程安排、天气情况，并给出穿衣建议，让出行准备更轻松。

## 适用场景
- 用户询问明天或特定日期的日程安排
- 用户需要天气信息和穿衣建议
- 用户说"明天有什么事"、"明天天气怎么样"、"明天穿什么"等
- 用户需要综合日程和天气做出行准备

## 步骤

### 1. 确认本地日历访问权限
通过本地命令直接访问Apple Calendar，不要依赖节点连接状态显示：
```bash
osascript -e 'tell application "Calendar" to get name of every calendar'
```
即使节点显示"未连接"，只要是在本地运行的电脑上，就可以直接通过命令访问日历。

### 2. 获取明天日程详情
查询明天的日程，包含主题、时间、地点、要求、相关人员：
```bash
osascript -e '
tell application "Calendar"
    set tomorrow to (current date) + 1 * days
    set hours of tomorrow to 0
    set minutes of tomorrow to 0
    set seconds of tomorrow to 0
    set dayEnd to tomorrow + 1 * days
    
    set output to ""
    repeat with cal in calendars
        set eventList to (every event of cal whose start date ≥ tomorrow and start date < dayEnd)
        repeat with evt in eventList
            set output to output & "主题: " & (summary of evt) & "|"
            set output to output & "时间: " & (start date of evt as string) & "|"
            set output to output & "地点: " & (location of evt) & "|"
            set output to output & "备注: " & (description of evt) & "
"
        end repeat
    end repeat
    return output
end tell
'
```

### 3. 获取天气信息
使用Tavily Search API查询指定城市的天气：
- 确认用户的base地点（如上海），查询该城市天气
- 获取温度、天气状况、风力等信息

### 4. 生成穿衣建议
根据天气信息给出穿衣建议：
- 温度范围 → 衣物厚度建议
- 是否有雨 → 是否需要带伞
- 风力情况 → 外套选择

### 5. 输出结果（纯文本格式）
使用纯文本格式输出，避免表格翻页问题：
```
📅 明天日程 (YYYY-MM-DD)

【事件1】
主题：xxx
时间：xx:xx - xx:xx
地点：xxx
要求：xxx
相关人员：xxx

🌤️ 明天天气 (上海)
温度：xx°C - xx°C
天气：xxx

👕 穿衣建议
xxx
```

## 常见问题与解决方案

❌ 依赖节点连接状态判断 → 节点显示"未连接"不代表无法访问，本地运行的电脑可以直接通过命令访问日历 → ✅ 直接使用osascript命令访问本地Apple Calendar

❌ 使用表格输出日程 → 飞书文档表格会自动翻页，用户查看不方便 → ✅ 使用纯文本格式输出，一目了然

❌ 查询天气未确认用户base地点 → 可能查询错误的城市天气 → ✅ 先确认用户base地点（如上海），再查询对应城市天气

❌ 日程信息不完整 → 只列出主题时间，遗漏地点、要求、相关人员 → ✅ 完整获取主题、时间、地点、要求、相关人员等所有字段

## 关键代码与配置

### 日历访问命令
```bash
# 获取日历列表
osascript -e 'tell application "Calendar" to get name of every calendar'

# 获取明天日程详情
osascript -e '
tell application "Calendar"
    set tomorrow to (current date) + 1 * days
    set hours of tomorrow to 0
    set minutes of tomorrow to 0
    set seconds of tomorrow to 0
    set dayEnd to tomorrow + 1 * days
    
    repeat with cal in calendars
        set eventList to (every event of cal whose start date ≥ tomorrow and start date < dayEnd)
        repeat with evt in eventList
            log "主题: " & (summary of evt)
            log "时间: " & (start date of evt as string)
            log "地点: " & (location of evt)
            log "备注: " & (description of evt)
        end repeat
    end repeat
end tell
'
```

### 天气查询配置
- 环境变量: `TAVILY_API_KEY`
- 备选服务: Brave Search (`BRAVE_API_KEY`), Serper (`SERPER_API_KEY`)

## 环境与前置条件
- macOS 系统（Apple Calendar 仅限 macOS）
- 本地运行环境（非远程服务器）
- Tavily API Key 已配置
- 用户base地点信息（用于天气查询）