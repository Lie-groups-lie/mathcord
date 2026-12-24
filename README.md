# Mathcord

在 Discord 中把文字和 LaTeX 公式排成一张图片。**一个服务器只需一位管理员安装。** 群成员直接在 Discord 里使用 `/m`，无需注册、下载或安装。

## 从 GitHub 克隆并启动

在运行 Bot 的电脑上安装 [Git](https://git-scm.com/downloads) 和 [Node.js 24](https://nodejs.org/)。打开 PowerShell 或终端，进入自己的非共享目录，运行以下三行。

```sh
git clone https://github.com/Lie-groups-lie/mathcord.git
cd mathcord
npm run launch
```

Windows 首次启动会打开本机设置向导，其他系统请打开终端显示的临时链接。依赖和 Chromium 在后台安装，等候时可以直接开始第一步。保持启动窗口打开，看到「Mathcord 已就绪」后即可关闭。Linux 如缺少浏览器系统依赖，参阅[安装说明](BOT.md#手动配置可选)。

**Windows 也可以双击启动。** 克隆后打开 `mathcord` 文件夹，双击 **Mathcord.cmd** 即可代替最后一行。没有 Git 时可在 GitHub 选择 **Code → Download ZIP** 并完整解压。

| 文件 | 作用 |
|---|---|
| **Mathcord.cmd** | 首次打开向导，以后直接启动。运行中再次双击不会多开一个 Bot。 |
| **Stop-Mathcord.cmd** | 等待当前任务完成后停止 Bot。已有频道图片保留，本机编辑缓存清空。 |
| Playground.cmd | 只想试排版时打开，不需要 Discord 账号。 |

## 首次设置

### 第一步　领取自己的 Bot Token

打开 [Discord Developer Portal](https://discord.com/developers/applications)，用管理服务器的账号登录。

1. 选择 **New Application**，名称可填 Mathcord，阅读并接受条款，点 **Create**。
2. 打开左侧 **Bot** 页面，在 Token 区域点 **Reset Token**，按提示验证身份，然后点 **Copy**。如果已有有效 Token，直接使用即可。重置会使旧 Token 失效。
3. 回到刚打开的本机向导，粘贴一次，点 **验证并继续**。不需要填写 Application ID 或 Client Secret。不要把 Token 发给任何人。

![本机首次安装页面](samples/setup.png)

### 第二步　邀请应用

点击 **在 Discord 中邀请**，在官方授权页选中目标服务器并授权。向导会自动查找新加入的服务器。如果之前已邀请，或自动查找暂停，点 **已授权？手动查看服务器**。

- **少填一步**　邀请前勾选「管理 Webhook」，后续由向导自动创建。该权限可能覆盖多个频道，请先确认范围。
- **限制在单个频道**　保持默认不勾选。邀请后在目标频道的「编辑频道 → 权限」中为 Bot 允许「查看频道」和「管理 Webhook」。若不想授予管理权限，使用下一步的手动选项。

无需管理员权限或特权 Intents。新应用的 Interactions Endpoint URL 保持为空。

### 第三步　选一个普通文字频道

按名称选择服务器和频道，必要时点「在 Discord 中核对频道」。向导会立即检查权限，按提示修改后点 **重新检查**。等本机安装完成，点 **确认并启动 Mathcord**。此时向导才会创建或复用本 Bot 的专用 Webhook、保存本机配置、自检、注册三个命令并启动。不会自动发测试消息。

若使用手动模式，在目标频道的「编辑频道 → 整合 → Webhook」中创建专用 Webhook，复制 URL，回到向导勾选「手动提供 Webhook」并粘贴。两种方式都不用复制服务器或频道 ID。

配置保存在本机明文 `.env`，不要上传或转发已配置的目录。向导完成后关闭临时端口，未完成的向导约 20 分钟后退出。主机运行期间保持联网和唤醒。无需 Cloudflare、付费服务器或公网端口。

## 成员怎么发公式

选中 `/m` 后，在 `text` 参数中填入 `Let $x>0$.` 并发送。要写多行推导，直接发送不带参数的 `/m`，在弹窗里写正文。作者可在消息菜单的 Apps 下选择 **Edit Math** 修改。

![数学消息示例](samples/bot-chat.png)

## 日常使用与更新

在克隆的目录里运行 `npm run launch` 开启、`npm run status` 查看状态、`npm run down` 停止。浏览器没打开时，用本机浏览器打开终端中的临时链接，勿分享。

更新版本时先停止 Bot，保留原目录和本机 `.env`。停止会清空编辑缓存。以下步骤同时刷新依赖和 Discord 命令。

```sh
npm run down
git pull --ff-only
npm ci
npm run connect
```

**只想预览**　运行 `npm start`，在浏览器打开终端显示的地址。按 Ctrl+C 关闭。

## Quick start

Install Git and Node.js 24, clone this repository, then run `npm run launch` from the project directory. On Windows you can also double-click **Mathcord.cmd**. Create a dedicated application in the Discord Developer Portal, paste its Bot Token into the local wizard, invite it, and select one text channel. Use `npm run down` to stop. Members only need Discord.

[详细配置与排错](BOT.md) · [Playground](PLAYGROUND.md) · [测试记录](FEASIBILITY.md) · [更新记录](CHANGELOG.md)
