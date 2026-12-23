# Mathcord Bot v0.2 · 单测试频道

管理员一次安装，成员使用官方客户端。在指定普通文字频道输入 `/m` 打开多行表单。提交后通过预先创建的 Incoming Webhook 以成员的服务器显示名与头像发送一张 PNG。它是应用消息，可能显示 APP。没有公开的原始文本或额外的 Bot 回复。成功后清除仅自己可见的交互提示。

- 消息菜单 → Apps → Edit Math。只允许原提交者，预填 Markdown + LaTeX。用 PATCH 替换附件，检查返回 ID 是否相同。没有删除重发逻辑。已有回复、表情、缩略图刷新及客户端实际表现待实测。
- 消息菜单 → Apps → Forget Math Source。清除作者在本机内存中的源文关联，仍保留 Discord 图片。源码与作者、消息 ID 只在单进程内保留，自成功提交起 24 小时失效，每分钟清理，重启即丢失。删除 Discord 消息不会提前清理缓存。表单有效 10 分钟，旧版本提交会被拒绝。附件不嵌入源码。失败时可能通过 Discord 私密交互回复返回 source.txt，平台可处理该附件与表单输入。不要提交敏感信息。
- 只接受指定服务器、频道且有发言及上传权限的成员。无需 Message Content Intent，无普通消息监听，不自动重试发布。Webhook 名称不能绕过 Discord 保留字限制。未确认发布时先检查频道，避免重复。极端情况下发布成功但响应丢失将无法恢复编辑关联。

## 离线复现

Node 24，兼容的 Chromium，中文推荐 fonts-noto-cjk。以下测试用模拟身份和内存 HTTP 替身，使用真实 Chromium。无需 .env 或启动 Playground。

```sh
npm ci
npx playwright install chromium
npm run test:bot
```

若已有 /usr/bin/chromium 可跳过安装浏览器，也可设置 CHROMIUM_PATH。依赖 discord.js 14.28.1 (Apache-2.0)。样例见 [短消息](samples/bot-short.png) 和 [推导](samples/bot-chat.png)。

## 仅在获得授权的测试服务器操作

1. 在 Discord Developer Portal 创建专用 Application 和 Bot。Gateway 模式，Interactions Endpoint URL 留空，只使用 Guilds intent。以 bot 与 applications.commands scopes 安装到测试服务器，给 Bot 查看测试频道权限。无需管理员、管理消息或管理 Webhook 权限。管理员在频道 Integrations 手动建立专用 Webhook，勿移到其他频道。
2. 在服务器命令权限中只向测试频道、测试成员开放这三个命令。成员需要 Use Application Commands、Send Messages、Attach Files。建议新建仅测试成员可见的文字频道。本版本不支持线程或私聊。
3. 在项目根目录运行 `cp .env.example .env` 和 `chmod 600 .env`。在本机编辑 .env，填写 Bot token、服务器 ID、频道 ID 及 https://discord.com/api/webhooks/ 开头的完整 URL。勿发到聊天、截图或提交仓库。泄露时重置 token 并重新创建 Webhook。
4. `npm run register` 校验 Webhook 后向指定服务器逐一创建或更新同名同类型命令，使用专用应用避免覆盖既有命令。首次安装或更改命令时执行。然后 `npm run bot` 启动单个实例。无需公网端口。停机用 Ctrl+C。停止进程不会移除已注册的命令。结束实验后可移除专用应用、撤销 Webhook 并清理 .env。
5. 试发下面的样例，再用作者和其他测试账号分别尝试编辑。先复制消息链接，编辑后比较 ID、回复和表情。确认只有一条公开消息，不触发 mentions。使用桌面和手机对比普通消息与图片，记录主题、字体缩放、附件宽高及清晰度。

```md
令 $u(x,t)=f(\xi)$，其中 $\xi=x-ct$。

代入 KdV 方程，得到

$$-cf'+6ff'+f'''=0.$$
```

## 字号与局限

默认 16 px 正文、22 px 行高、1.08 倍数学、上下 2 px，1× 导出。MATH_WIDTH 可设 320、360、400、480。短消息自动收窄，长公式允许扩至 640 px，超过 640 × 680 拒绝并提示拆分。MATH_BACKGROUND 可选 dark、light、transparent-white、transparent-black。透明白字只适合暗色接收背景，黑字反之。频道统一配置，无法跟随每位读者的主题或字号。没有任何 API 能强制客户端按 1:1 显示。表单最多 4000 字符，同时最多处理两个渲染请求。

本版本只供受信任的小范围测试。不要在有敏感文件的主机上运行，建议隔离 Chromium、限制外连并使用非特权账户。没有持久恢复、多实例锁或生产级限流。未连接真实 Discord。授权测试前参考 [Interactions](https://docs.discord.com/developers/interactions/receiving-and-responding)、[Webhook](https://docs.discord.com/developers/resources/webhook) 和 [命令](https://docs.discord.com/developers/interactions/application-commands)。

## 从 GitHub 下载后测试

在仓库首页选择 Code → Download ZIP，完整解压。在有 package.json 的目录打开终端。Windows PowerShell 使用 `Copy-Item .env.example .env`，确认实际文件名没有 .txt 后缀。不要把本地配置文件上传 GitHub。只想检查排版时不需要配置 Discord。

如果使用 Docker Desktop，可以跳过本机 Node 安装。先准备 .env，然后执行 README 的 Docker Compose 步骤。容器内用 node bot.js register 注册命令。停止容器后缓存的编辑源码会丢失。不要同时启动 Node 版和 Docker 版。
