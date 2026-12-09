# Branchfold 产品评估与发展报告

**评估日期：** 2026-12-08  
**当前版本：** Branchfold 0.7.1  
**当前定位：** 面向 Codex Desktop 的本地优先 AI 对话可视化工具

## 一、执行摘要

Branchfold 已经不再只是一个视觉原型。当前版本已经形成完整的核心闭环：读取真实本机对话，将每轮 Q&A 转化为可持续维护的图谱；新节点增量加入而不破坏旧布局；用户可以通过分支、收藏、弃用、连线、子树选择和整体移动整理长期对话。

下一阶段不宜继续大量增加零散按钮，而应进入三个阶段：

1. 完成 Codex 版本的 GitHub 开源发布工程；
2. 加强数据可靠性、自动化测试和恢复能力；
3. 将 Branchfold Core 与 Codex 数据读取层分离，通过 MCP 和宿主适配器扩展到 Claude Code、Gemini CLI 等平台。

## 二、当前版本评分

| 维度 | 评分 | 判断 |
| --- | ---: | --- |
| 产品创意 | 9.0/10 | 将冗长的线性 AI 对话转化为可整理、可回溯的认知地图，定位清晰。 |
| 核心功能 | 8.7/10 | 同步、自动续接、指定分支、未读、子树移动、弃用和收藏已经形成闭环。 |
| 交互体验 | 8.3/10 | 操作已经比较直接，但仍需测试窄侧栏、键盘、无障碍与超大画布。 |
| 视觉设计 | 8.4/10 | Tech Couture 配色、护眼背景、圆角界面和状态层级已经形成统一语言。 |
| 数据可靠性 | 7.3/10 | 自动保存可用，但缺少备份、迁移、损坏恢复和冲突处理。 |
| 工程成熟度 | 6.5/10 | 可以稳定运行，但测试、CI、模块边界和发布工程仍不足。 |
| 开源发布准备度 | 5.5/10 | 产品本身明显强于当前仓库包装、文档和安装体验。 |
| 跨平台潜力 | 9.0/10 | 产品概念天然适用于 Codex、Claude Code、Gemini CLI 等 Agent。 |

综合判断：作为个人产品约 **8.6/10**，作为公开 Beta 约 **7.5/10**，作为成熟开源项目约 **6.5/10**。

## 三、当前核心优势

- 读取并合并真实的本机 Codex 对话历史。
- 同步重命名后的聊天标题。
- 新 Q&A 默认连接到上一轮，减少人工画线。
- 可以指定旧节点作为下一轮分支起点。
- 新节点加入时不移动旧节点，也不重置视野。
- 未读红点、数量和定位功能让增量内容清晰可见。
- 支持节点拖动、手动连接、断开、撤销和全览。
- 支持星标和五种高识别度颜色。
- 弃用节点保留在画布上并统一变灰，避免误删除。
- 支持选择整棵子树、加强节点与内部连线显示，并保持结构整体移动。
- 界面操作语言保持英文，对话内容保留原始语言。

Branchfold 的差异化不只是“画一棵树”，而是：**自动采集对话、非破坏式增量布局、明确分支、持久化整理和快速视觉回忆的组合。**

## 四、最高优先级改进

### P0：开源发布准备

- 初始化并规范 Git 仓库。
- 重写已经过时的 README，建议英文主页配合中文说明。
- 添加 LICENSE、CHANGELOG、CONTRIBUTING 和隐私说明。
- 添加 20–40 秒演示 GIF 和三到五张关键截图。
- 写清安装、重启、调用 Branchfold、选择本机会话和故障排查流程。
- 使用 `.gitignore` 排除本机布局、日志、私人对话和生成文件。
- 检查绝对路径、私人内容及机器相关配置。

### P1：可靠性与维护性

- 增加布局快照、备份与恢复。
- 为 Branchfold 保存格式增加 schema version 和迁移逻辑。
- 处理损坏、写入中、归档、重命名和超大对话。
- 为历史解析和状态操作增加单元测试。
- 为刷新、新节点、分支、子树操作和持久化增加端到端测试。
- 使用 GitHub Actions 自动运行语法检查和测试。
- 测试数百至数千节点下的渲染与交互性能。

### P2：克制的产品增强

- 搜索节点并直接定位。
- 按 unread、starred、deprecated 和 color 过滤。
- 导出可移植的 Branchfold JSON。
- 导出 SVG、PNG 或 PDF。
- 增加极简首次使用引导。
- 增加键盘导航和无障碍验证。
- 大型图谱可考虑默认隐藏的 minimap。

AI 语义关系判断适合作为“建议连接”，不应自动修改图谱。保持用户控制是 Branchfold 的重要产品价值。

## 五、GitHub 发布与增长判断

好项目不会仅仅因为上传到 GitHub 就自动获得大量流量。GitHub 可以通过 stars、topics、活跃度、关注关系、搜索和 Explore 放大已有关注，但第一批真实用户通常仍需要外部传播。

建议定位：

> Turn long AI coding conversations into a persistent, editable knowledge tree.

备选定位：

> A local-first conversation map for Codex, Claude Code, and Gemini CLI.

仓库首页应在十秒内回答：

1. Branchfold 解决什么问题？
2. 实际使用效果是什么？
3. 它为什么不是普通思维导图？
4. 能否在三分钟内安装，以及它会读取哪些私人数据？

### 推荐发布节奏

1. 完成仓库、文档、演示和 Beta Release。
2. 找 10–20 位重度 Agent 用户进行真实测试。
3. 根据反馈优先改善安装成功率和可靠性。
4. 在相关开发者社区发布以问题为中心的演示。
5. 保持清晰的 Release 节奏并快速回应 issue。

不建议购买 stars 或在无关社区刷屏。比星数更重要的指标包括：成功安装数、首次同步成功率、七日留存、issue、fork、贡献者和用户主动推荐。

## 六、跨平台架构建议

```text
Branchfold UI
   │
Branchfold Core
   ├── conversation graph schema
   ├── layout and state
   ├── search and filtering
   └── import and export
   │
Branchfold MCP Server
   ├── list conversations
   ├── read conversation
   ├── refresh conversation
   └── open or update Branchfold
   │
Host adapters
   ├── Codex adapter
   ├── Claude Code adapter
   ├── Gemini CLI adapter
   └── generic JSON/Markdown adapter
```

原始对话数据与用户整理状态必须分开：

```text
Conversation source
- host
- conversation ID
- title
- messages
- timestamps

Branchfold state
- node positions
- custom edges
- colors
- starred
- deprecated
- unread
- branch anchors
```

MCP 可以统一工具和资源接口，但不会自动产生统一的聊天历史接口。每个平台仍需要轻量适配器：

```text
listConversations()
readConversation(id)
watchConversation(id)
getConversationTitle(id)
locateOriginalMessage(messageId)
```

如果宿主不开放对话历史，应退回到官方导出、用户授权选择本机历史、Agent 主动写入当前轮，以及通用 JSON/Markdown 导入。

## 七、推荐实施顺序

1. 完成并发布以 Codex 为主的 Beta 仓库。
2. 将 Branchfold Core 与 Codex 历史适配器分离。
3. 定义并版本化 Branchfold Conversation Schema。
4. 实现 JSON 导入导出作为最低兼容层。
5. 将 MCP server 改为宿主无关版本。
6. 验证同一个 MCP server 能被 Codex、Claude Code 和 Gemini CLI 识别。
7. 先开发 Claude Code adapter，再开发 Gemini CLI adapter。
8. 后续功能必须保持当前低摩擦、低复杂度的交互原则。

## 八、本轮新增改进

- 选择子树后点击 Deprecate，将整棵选中子树统一弃用；全部已弃用时再次点击可整棵恢复。
- 子树批量弃用或恢复被记录为一次编辑，一次 Undo 即可撤销整批操作。
- 自动追加节点的纵向间距由 `1.4` 提高至 `1.85`，改善缩小画布时节点过密的问题。
- 间距调整只影响以后自动出现的新节点，不擅自移动已有布局。

## 九、结论

Branchfold 已经适合从实验性 UI 转向正式产品。下一阶段最大的收益将来自可信的发布包装、文档、恢复机制、自动测试和跨平台能力，而不是继续增加更多可见控件。
