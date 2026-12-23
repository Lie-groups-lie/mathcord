# Mathcord 可行性评审

**建议** 继续验证短推导的 Bot 回复。长证明保留源码，优先评估受控网页。若没有频道成员鉴权、撤权和删除机制，私人内容留在本地或原频道。

## 本地证据

本机 Node 24.22.3、系统 Chromium，npm test 通过。下表为同一轮各一次的服务端解析和截图时间，包含新建页面，不含前端防抖、预览请求和网络传输。见 [原始数据](samples/results.json) 与 [界面](samples/playground.png)。不同配置同时改变多个变量，不能据此推导单因素性能。

|样例|CSS 宽 / 字号 / 倍率|实际 PNG 像素|毫秒|字节|
|---|---|---|---:|---:|
|[KdV 深色](samples/kdv.png)|600 / 16 / 2|1200 × 678|991|72453|
|[代数浅色](samples/algebra.png)|360 / 14 / 3|1080 × 672|954|50764|
|[证明深色](samples/proof.png)|900 / 18 / 1|900 × 729|1030|86412|
|[证明扩宽](samples/wide.png)|360 → 565 / 16 / 2|1130 × 1304|1149|178574|
|[透明黑字](samples/clear.png)|600 / 16 / 2|1200 × 678|853|78412|
|[KdV 浅色](samples/light.png)|900 / 20 / 1|900 × 386|919|38655|

- **已验证** 三个行内公式、KdV 两块公式、矩阵、代码围栏、行内代码、转义美元、非法命令和未闭合输入通过解析断言。脚本、图片、恶意链接及 TeX 链接未生成活动元素。浏览器检查了三种模式及 360、768、900 视口页面宽度。PNG 文件头与报告宽高一致。首轮暴露的首屏截断与行内公式样式冲突已修复。
- **部分验证** KdV 图保留了引入变量、方程、积分的顺序，适合多公式短消息。单公式场景收益有限。未做真实读者对照实验。中英混排、矩阵、列表、粗体和长式见成图。代码保护仅测解析，尚缺复杂嵌套 Markdown 回归。
- **已验证** 两种实色主题可读，透明像素不会调整字色，黑字落在深色背景可能看不清。默认推荐实色，透明仅用于已知背景。
- **部分验证** HTML 可换行和选择文字，默认保留 MathML。图片扁平化后失去文字选择、语义朗读与重排。565 px 宽证明若缩到 300 px，16 px 字等效约 8.5 px，提高倍率仅改善清晰度。移动端风险高。建议保留原消息，补充附件描述和受权限保护的源码访问。未测试读屏器、真实 iPad Safari 或 Discord 客户端，视口模拟不能证明触摸兼容。
- **平台不支持** Bot 不能改写他人原文，消息接口不支持任意 HTML/CSS/MathML 注入。附件不能跟随客户端自动重排。APP、头像与时间仅用于界面比较。

## 发布路径

|模式|状态|下一步|
|---|---|---|
|A Bot 回复|未验证，只有本地请求示意|先在白名单测试频道用消息上下文命令显式选中原文，或用 slash + modal 提交新内容。回复保留原文但会重复占位。检查附件缩放、压缩、点击放大、通知和阅读顺序。|
|B Webhook|部分验证，仅文档|可覆盖 username 与 avatar_url，须取自已核验的实际作者。仍为应用新消息，不能继承作者身份和原 ID。APP 外观、自然度、引用及通知未测。|
|C 发布后删除|未验证，未实现|删除可能破坏回复链、审计、编辑和恢复。即使发布成功也不删除。未来需单独明确授权、限定频道和恢复方案。|

后续适配器应拒绝 Bot/Webhook 来源，按频道和原消息 ID 原子去重，记录成功响应的渲染消息 ID，失败重试前对账。当前无真实 ID、持久化或循环测试。禁用 mentions 和回复提醒。A 按需授予 VIEW_CHANNEL、SEND_MESSAGES、ATTACH_FILES、回复所需 READ_MESSAGE_HISTORY。创建或管理 Webhook 才申请 MANAGE_WEBHOOKS。删除他人消息需 MANAGE_MESSAGES。若监听普通消息，MESSAGE_CONTENT 为特权 Intent，须在开发者门户启用，按应用验证状态申请批准。凭证仅由服务端环境变量提供。

已核对 Discord 官方 [Message](https://docs.discord.com/developers/resources/message)、[Webhook](https://docs.discord.com/developers/resources/webhook)、[Gateway](https://docs.discord.com/developers/events/gateway)、[Permissions](https://docs.discord.com/developers/topics/permissions)。本次没有 Discord API 发布、授权或删除操作。

## v0.2 增量测试

已实现模式 B 的命令表单、Webhook 发送和原附件更新代码。真实平台仍未验证。离线 npm run test:bot 通过，覆盖频道与权限、Webhook 目标检查、私有表单、重复提交、非作者、并发旧版本、POST / PATCH、禁用 mentions、错误输入、清除源码和真实截图。短句 163 × 28 (2002 字节)，推导 267 × 86 (8809 字节)。原 test.js 回归通过，六组字节数与上表一致，依次耗时 1554、1667、1563、1726、1925、1738 ms。npm audit 未报告已知漏洞。详见 [BOT.md](BOT.md)。
