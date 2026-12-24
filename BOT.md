# Mathcord Bot v0.2 · 单测试频道

管理员一次安装，成员使用官方客户端。在指定普通文字频道选择 Mathcord 的 `/m`，按需要选择输入方式。

- 快速发送。点选可选参数 `text`，填写例如 `Let $x>0$.`，发送后直接发布图片，无需二次确认。
- 多行编辑。省略 `text`，直接发送命令，在弹窗中输入整段 Markdown 和 LaTeX 并提交。长证明或需要换行的公式建议使用弹窗。

两种方式都最多接受 4000 个字符。提交后通过预先创建的 Incoming Webhook 以成员的服务器显示名与头像发送一张 PNG。它是应用消息，可能显示 APP。没有公开的原始文本或额外的 Bot 回复。成功后清除仅自己可见的交互提示。

- 消息菜单 → Apps → Edit Math。只允许原提交者，预填 Markdown + LaTeX。用 PATCH 替换附件，检查返回 ID 是否相同。没有删除重发逻辑。已有回复、表情、缩略图刷新及客户端实际表现待实测。
- 消息菜单 → Apps → Forget Math Source。清除作者在本机内存中的源文关联，仍保留 Discord 图片。源码与作者、消息 ID 只在单进程内保留，自成功提交起 24 小时失效，每分钟清理，重启即丢失。删除 Discord 消息不会提前清理缓存。表单有效 10 分钟，旧版本提交会被拒绝。附件不嵌入源码。失败时可能通过 Discord 私密交互回复返回 source.txt，平台可处理该附件与表单输入。不要提交敏感信息。
- 只接受指定服务器、频道且有发言及上传权限的成员。无需 Message Content Intent，无普通消息监听，不自动重试发布。Webhook 名称不能绕过 Discord 保留字限制。未确认发布时先检查频道，避免重复。极端情况下发布成功但响应丢失将无法恢复编辑关联。

## 日常开关

在运行 Bot 的电脑上打开项目根目录。每次只执行需要的命令。

| 操作 | 命令 |
|---|---|
| 后台开启，关闭终端后仍可运行 | `npm run up` |
| 查看本目录的进程和就绪状态 | `npm run status` |
| 停止接收新任务，等待当前任务结束后退出 | `npm run down` |
| 查看最近运行记录 | `Get-Content mathcord.log -Tail 20` |
| 前台调试，Ctrl+C 退出 | `npm run bot` |

切换配置前先停机，修改后重新自检和开启。停机不删除频道图片或已注册的命令，但会清空可编辑源码。后台方式不会设置开机自启。电脑睡眠、关机或断网会影响响应。Docker 使用 Compose 自己的开关。实例记录保存在本目录的 .mathcord，只用于同一目录，不能阻止其他电脑、容器或另一份仓库使用同一个 Token。

运行主机通过出站 HTTPS 和 Gateway 连接 Discord。用户输入经 Discord 传给主机，主机用 Node 和 Chromium 排版，PNG 通过频道 Webhook 上传至 Discord。浏览器在首次渲染时启动，连续空闲两分钟后自动关闭，下一次渲染需重新启动。后台仍有心跳和连接保活流量。Bot 无需监听端口，也无需开启 `npm start`。后者是独立的[本机预览网页](PLAYGROUND.md)。

## 新主机快速安装

首选 [README 的一次性设置向导](README.md#windows-首次安装)。Windows 双击 Mathcord.cmd，其他系统在终端运行 npm run launch 后打开打印出的本机链接。Stop-Mathcord.cmd 和 npm run down 都只操作本目录的实例。

- 本机向导只监听 127.0.0.1 的随机端口，完成后自动关闭。若意外刷新，使用启动窗口中的原链接。
- 若权限不足，可在一个目标频道向 Bot 授予查看频道和管理 Webhook 权限，或改用手动 Webhook。自动方式仅尝试复用此 Bot 在目标频道创建的名为 Mathcord 的 Webhook。
- 若自检、注册或启动失败，重试即可。已有部分自定义配置不会被向导覆盖，请手动补齐，或先将原文件备份到安全位置。

## 手动配置（可选）

仅自托管者需要 Git 和 Node.js 24。也可下载 ZIP 解压，进入含 package.json 的目录后从第三行开始。选择自己有写权限、未对外共享的目录。

```sh
git clone https://github.com/Lie-groups-lie/mathcord.git
cd mathcord
npm run setup
```

在 [Developer Portal](https://discord.com/developers/applications) 创建专用应用，启用服务器安装。用公开 Application ID 替换 `npm run setup -- APPLICATION_ID` 中的占位符可生成邀请链接。仅传公开 ID，切勿在命令行填写 Token 或 Webhook。该命令保留已有 .env。安装者在 Discord 核对目标服务器后授权。链接不请求额外权限，Bot 仍可能继承服务器默认角色和频道覆盖权限。请按下表核对实际可见范围。

| 范围 | 设置 |
|---|---|
| 主机 | 只在本机 .env 填写 DISCORD_TOKEN 和 DISCORD_WEBHOOK_URL。保留两个 ID 的空行，首次 connect 时核对频道链接，输入 y 自动补齐。已有 ID 不会被覆盖。 |
| 服务器 | 命令只注册到指定服务器。服务器设置中的集成可按角色、成员和频道限制命令。邀请链接本身不会配置 Webhook 或启动计算主机。 |
| 频道 | 指定一个普通文字频道，给 Bot 查看频道权限。由有管理 Webhook 权限的人在同一频道创建专用 Incoming Webhook。无需给 Bot 管理员或管理 Webhook 权限。 |
| 成员 | 在目标频道授予查看频道、使用应用命令、发送消息和附加文件权限。需要限定成员时，使用私密频道和指定角色，并检查分类继承及成员覆盖。 |

填好配置后只需运行 `npm run connect`。它准备依赖，然后依次执行 `npm run check`、`npm run register` 和 `npm run up`。Linux 主机还需安装 Chromium 系统依赖及中文字体。

自检只读访问 Discord 并本地渲染，不发消息，不能代替成员实际权限测试。注册会更新指定服务器同名同类型的命令。仅在初次安装或命令定义变化时注册。当前应用即使在别处能看见命令，也会拒绝其他服务器、频道、私信和线程。要让全服成员使用，可以让所有符合权限的成员访问同一个数学频道。当前不支持自动向所有频道发布。

## 离线复现

Node 24，兼容的 Chromium，中文推荐 fonts-noto-cjk。以下测试用模拟身份和内存 HTTP 替身，使用真实 Chromium。无需 .env 或启动 Playground。

```sh
npm ci
npx playwright install chromium
npm run test:bot
```

若已有 /usr/bin/chromium 可跳过安装浏览器，也可设置 CHROMIUM_PATH。依赖 discord.js 14.28.1 (Apache-2.0)。样例见 [短消息](samples/bot-short.png) 和 [推导](samples/bot-chat.png)。

## 测试服务器核对清单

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

本版本只供受信任的小范围测试。不要在有敏感文件的主机上运行，建议隔离 Chromium、限制外连并使用非特权账户。没有持久恢复、跨目录实例锁或生产级限流。授权测试前参考 [Interactions](https://docs.discord.com/developers/interactions/receiving-and-responding)、[Webhook](https://docs.discord.com/developers/resources/webhook) 和 [命令](https://docs.discord.com/developers/interactions/application-commands)。

## 从 GitHub 下载后测试

在仓库首页选择 Code → Download ZIP，完整解压，按 README 启动。不要把本地配置文件上传 GitHub。只想检查排版时不需要配置 Discord。

如果使用 Docker Desktop，可以跳过本机 Node 安装。先准备 .env，然后执行本文下方的 Docker Compose 步骤。容器内用 node bot.js register 注册命令。停止容器后缓存的编辑源码会丢失。不要同时启动 Node 版和 Docker 版。

## 排查交互超时

启动单个实例后查看标准输出。需要留存时可在 PowerShell 使用 `npm run bot > mathcord.log`，另开窗口用 `Get-Content .\mathcord.log -Tail 30 -Wait` 查看。日志含运行时间和活动频率，按需清理。请勿打印原始事件、请求对象、错误正文或环境变量。

- `ready` 给出服务器和频道的缓存情况。`gateway` 每 45 秒报告连接状态和最近一次心跳延迟。心跳正常也可能发生 REST 超时。
- 同一次交互按 `seq` 查看。先找 `INTERACTION_CREATE`，再找 `InteractionCreate`。只有前者时，检查客户端事件分发。两者都没有时，核对选中的应用、Gateway 连接以及 Developer Portal 的 Interactions Endpoint URL。使用 Gateway 接收交互时应留空。
- `compose` 的 `mode` 为 `direct` 或 `modal`。确认交互后，渲染和 Webhook 频道校验并行执行，两者成功才上传。用 `publish.ok` 的 `sinceReceiveMs` 对比从收到提交到发布成功的耗时，避免重复计算并行步骤。
- `scope` 和 `permissions` 记录范围及权限判断。`disabled` 为 null 表示无法检查成员超时状态，按无权限处理。
- 打开表单看 `showModal`，提交表单会产生新的序号，先看 `deferReply`，再看 `render`、`png` 和 `webhook`。`ms` 为单步耗时，`sinceReceiveMs` 从本机收到 Gateway 事件起算，不含事件到达前的网络延迟。Discord 要求在 3 秒内初次响应。
- 为减少首次响应的建连时间，Bot 每 30 秒检查一次 REST 连接。如果过去 20 秒没有 REST 响应，会通过同一连接池读取公开的 Gateway 地址。`rest.warm` 记录耗时，`rest.connected` 表示新连接建立。
- 10062 表示交互未知，检查是否过期。40060 表示已经确认，检查是否有重复实例或重复响应。50035 表示请求体无效，检查组件序列化。发布结果不明确时先查看频道，避免重复发送。

## Docker Compose

配置好 .env 后也可以使用 Docker。先停止本机 Node 版。命令已注册时可跳过第二行。

```sh
docker compose build
docker compose run --rm mathcord node bot.js register
docker compose up -d
```

用 `docker compose down` 停止。无需映射入站端口。
