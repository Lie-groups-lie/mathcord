# Unreleased

- Launch a fresh clone with `npm run launch`. The local wizard verifies the bot, offers channel selection and sets up the webhook and guild commands.
- Send directly using `/m text` or omit the option for the multiline editor.
- Reuse Discord connections, verify the target while rendering, and release Chromium after two idle minutes.
- Add background start, status and stop commands, filtered timing logs, and automatic port selection for the Playground.

# v0.2.0-alpha.1

First self-hosted test build for a single Discord channel.

- Compose with /m and render one compact PNG using KaTeX and Chromium.
- Edit the original webhook attachment or discard cached source through message commands.
- Check authorship, channel, member permissions and stale forms.
- Run the offline renderer tests and Playground with Node 24. A Docker Compose configuration is included.
- Live Discord behavior has not been verified. This build is intended for controlled testing.
