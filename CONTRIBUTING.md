# Contributing to GitAsere

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Report a bug or suggest a feature

Search [existing issues](https://github.com/ragnarok22/gitasere/issues) before opening a new one.
Use the [issue templates](https://github.com/ragnarok22/gitasere/issues/new/choose) to describe what
you found or what you would like to change. For security concerns, follow the
[security policy](SECURITY.md).

## Set up and verify changes

Follow the [setup instructions](README.md#setup) for Node.js, pnpm, and a GitHub token with
public-repository access only. Keep the token in `.env.local`.

Run the checks relevant to your changes:

```bash
make lint typecheck test
```

For changes to the browser or video rendering flows, install `ffmpeg` and Playwright's Chromium
(`pnpm exec playwright install chromium`), then run `make build e2e`. The end-to-end tests use a
fake GitHub API and do not require a real token.

## Open a pull request

- Keep the pull request focused. Open an issue first to discuss larger changes.
- Write code and technical documentation in English. Keep user-facing app and video copy in
  Cuban Spanish.
- Explain what changed and why, link any related issue, and list the checks you ran.
- For visible changes, include a screenshot or a short clip when it helps reviewers.
