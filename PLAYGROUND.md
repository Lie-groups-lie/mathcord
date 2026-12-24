# Mathcord · 数学消息 Playground
 
**v0.2 Discord Bot** 已新增独立入口。参阅 [BOT.md](BOT.md) 配置与离线验证。下文是 v0.1 本地 Playground，仍与真实 Discord 分离。

计划按解析与样例、双栏预览、PNG 截图、模拟发布、浏览器验收推进。假设单用户本地运行，Node 24、markdown-it、KaTeX、Playwright Chromium 和中英文字体可用。无需凭证，不保存草稿，不连接 Discord。

## 本地复现

安装 Node.js 24 后，Windows 可直接双击 Playground.cmd 自动打开浏览器，或在项目根目录运行以下命令。首次启动会联网准备依赖。已有 /usr/bin/chromium 可跳过浏览器安装，也可设置 CHROMIUM_PATH 指向兼容浏览器。Linux 中文建议安装 fonts-noto-cjk。

```sh
npm start
```

打开终端实际输出的本机地址。默认尝试 5173，已被占用时自动换到空闲端口。`npm start -- 0` 直接使用临时端口，`npm start -- 5180` 优先使用 5180。按 Ctrl+C 停止预览。保持服务运行时可在另一终端执行 `npm run test:preview -- 5180`，把 5180 改为实际端口。完整的 `npm test` 自行分配临时端口。测试会覆盖 samples 中的公开样例和截图。修改源码后重启构建。仅监听回环地址，勿将无认证服务暴露到公网。日常运行 Bot 无需启动此网页。

- Source 下拉切换三个样例，Reset 恢复当前样例。切换、重置或刷新前请 Copy Source。编辑器通过同源 POST 把内容交给本机进程，应用不写入消息或访问第三方。高亮只是提示，解析以右栏为准。
- Raw 为纯文本，Ideal HTML 为可选取、随容器换行的理想效果。Discord Payload 使用真实 PNG，单击切换原尺寸。View mock request 仅展示模式 A 的 JSON 和附件大小。作者、时间、APP 和频道均为示意。
- 默认 KaTeX 同时生成 HTML 和 MathML，HTML only 用来比较移除辅助标记后的结果。Background 选择实色或固定白字、黑字透明图。HTML 始终跟随主题。下载只含消息正文。
- 支持常见 Markdown 子集。禁用 HTML、链接和远程图片，美元块建议单独成段，避免内部空行。警告时保留输入，非法 TeX 原样显示。输入最多 12000 UTF-16 单元，单式 2500，前 150 个公式渲染。解析 Worker 限时 2 秒，截图页限时 8 秒，最多同时处理 3 个请求，图片上限 6000 × 12000 且不超过 1800 万像素。超限请降倍率或分段。截图页拦截外部请求，字体内嵌。仅供可信本地实验，未做多租户安全加固。
- 入口 server.js 使用 esbuild 打包 src/ui.js，src/core.js 负责解析，public/math.css 共用排版，test.js 执行断言与截图。无需 .env。

## 依赖核对

实际使用 markdown-it 15.2.0、KaTeX 0.19.1、esbuild 0.28.2（MIT），Playwright 1.66.1（Apache-2.0），lucide 1.95.0（ISC），Inter 5.3.2 和 JetBrains Mono 5.3.1（Fontsource，OFL-1.1）。版本见 package-lock.json。本次 npm audit 报告 0 项已知漏洞。再分发打包资源时保留相应许可证与字体声明。
