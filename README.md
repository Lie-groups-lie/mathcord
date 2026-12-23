# Mathcord

Self-hosted Markdown and LaTeX messages for Discord. **v0.2.0-alpha.1** targets one private test channel. Members use the official Discord client without installing anything.

[中文安装指南](BOT.md) · [Playground](PLAYGROUND.md) · [Test results](FEASIBILITY.md) · [Changes](CHANGELOG.md)

![Compact mathematical message](samples/bot-chat.png)

Use `/m` to compose a message. Mathcord renders the text and equations together and posts one PNG through the channel webhook. The display name and avatar come from the submitting member. Discord owns the presentation and may show an APP badge. **Apps → Edit Math** updates the same attachment for the original author. **Forget Math Source** clears the in-memory copy.

## Try without Discord

Download and extract the source ZIP or clone the repository. In the directory containing package.json, use Node.js 24 and npm.

```sh
npm ci
npx playwright install chromium
npm run test:bot
npm start
```

Visit http://127.0.0.1:5173/ for the local editor. On Linux, install Chromium system dependencies and fonts-noto-cjk for Chinese. A system Chromium at /usr/bin/chromium or CHROMIUM_PATH takes precedence. Stop the editor before running `npm test`, which starts its own server on port 5173 and regenerates the samples.

## Run in a test guild

1. Create a dedicated application in the [Discord Developer Portal](https://discord.com/developers/applications). Install it with bot and applications.commands scopes. Give it View Channel in a private text channel. Leave the interactions endpoint blank. No privileged intents are needed.
2. Create an incoming webhook in that same channel. Restrict command access to test members. They need Send Messages, Attach Files and Use Application Commands.
3. Copy .env.example to .env and enter the bot token, guild ID, channel ID and webhook URL locally. Keep this file out of Git. Never share credentials in issues or screenshots.
4. Run `npm run register` once to create or update the three guild commands, then `npm run bot`. Keep one instance online. The Playground is independent.

### Docker Compose alternative

After configuring .env, run from the repository root:

```sh
docker compose build
docker compose run --rm mathcord node bot.js register
docker compose up -d
docker compose logs -f mathcord
```

Stop with `docker compose down`. No inbound port is required.

## Alpha limitations

The operator supplies an always-on host. Only use a trusted test guild and an isolated host. Source text is held in memory for up to 24 hours after each successful submission and disappears on restart. Discord still receives the form and stores the image. PNGs cannot reflow or adapt to the reader's theme. Live Discord delivery, editing and mobile scaling still require manual verification. See [the test plan](BOT.md).
