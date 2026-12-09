# GitAsere

**Tu año en GitHub, pero cubaneao.** (Your year on GitHub, Cuban style.)

Type a GitHub username, preview the yearly recap and download it as a vertical MP4 ready to share.
No sign-up, no login, no account connection, public data only. The app and the video are in Cuban
Spanish; the codebase is in English.

## Features

- Real statistics from the GitHub GraphQL API: commits, repositories, busiest repository, busiest
  month and day, longest streak, favourite weekday, top three repositories, calendar, languages, pull
  requests and issues.
- 1080 × 1920 video at 30 fps, H.264 + AAC, about 36 seconds, with original music and sound effects.
- A "persona of the year" picked from your most distinctive habit, and a shareable coder card as the
  closing frame.
- The Friday scene: a pretend GitHub Action that cancels deploys based on your Friday commits (the
  number is real, the workflow is a joke).
- The coder card can also be downloaded on its own as a 1080 × 1920 PNG, ready for stories.
- The video is rendered in your browser, with a server fallback.

## Setup

Requires Node 22 or newer and pnpm.

```bash
pnpm install
cp .env.example .env.local   # then put your token in GITHUB_TOKEN
pnpm video:bundle            # needed for server-side rendering
pnpm dev
```

### GitHub token

Create a [fine-grained personal access token](https://github.com/settings/personal-access-tokens/new)
with **Repository access: Public repositories** and no extra permissions. It never leaves the server.

Do not use a token that can read private repositories. GitAsere filters private and internal
repositories anyway, but the token should not be able to see them.

## Deployment

With Docker:

```bash
cp .env.example .env         # set GITHUB_TOKEN
docker compose up --build
```

Without Docker:

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

It is designed for **a single instance**: the cache, rate limits and render queue live in memory.
There is no database.

| Variable             | Purpose                                                                        | Default |
| -------------------- | ------------------------------------------------------------------------------ | ------- |
| `GITHUB_TOKEN`       | GitHub API access (required)                                                   |         |
| `TRUST_PROXY`        | `true` if a proxy you control writes `X-Forwarded-For`, so limits apply per IP | `false` |
| `RENDER_CONCURRENCY` | Concurrent server renders                                                      | `1`     |
| `RENDER_QUEUE_LIMIT` | Running plus queued jobs before new ones are rejected                          | `4`     |

Without `TRUST_PROXY` all visitors share one quota. In production, put a proxy in front (HTTPS) and
enable it.

Server-side rendering needs roughly 2–3 GB of RAM.

An uncached user costs 10 to 55 points of GitHub's 5,000 per hour, so one token serves roughly 100 to
500 new users per hour. Very active accounts can take around 40 seconds to load.

## How the numbers are computed

- **Year:** the current one, from January 1st to today. During January the previous year is shown.
- **Public repositories only.** GitHub's contribution calendar is not used because it can include
  anonymised private contributions. The calendar is rebuilt from the commits of each public
  repository.
- **Commits:** the ones GitHub counts as contributions (default branch or `gh-pages`, with an email
  linked to the account; commits in forks do not count).
- **Streak, month and day:** commits only.
- **Fridays and favourite weekday:** based on the date GitHub records for each commit.
- **Persona:** each trait (Fridays, weekends, pull requests, languages, constancy, streak, single-day
  bursts) is scored against a threshold and the strongest one wins. See `src/stats/persona.ts`.
- **Languages (estimated):** GitHub does not say which language each commit touched. Each repository
  splits your commits across its languages by bytes of code.
- **Pull requests and issues:** opened by you in public repositories during the year.
- **Limit:** GitHub returns at most 100 repositories per query. Queries run month by month and any
  window that hits the cap is split in half. Only a single day with more than 100 repositories can
  be truncated, and then the site says so.

## Browsers

The video is rendered with WebCodecs (Chrome/Edge 94+, Firefox 130+, Safari 26+). If the browser
cannot encode H.264 and AAC, the server renders it. Add `?render=server` to the results URL to force
that path.

Browser rendering may log a warning that Mediabunny was loaded twice. It comes from the encoder
packages and does not affect the file.

## Development

```bash
make lint typecheck test      # or pnpm lint, etc.
make coverage
make build e2e                # e2e uses a fake GitHub: no token needed
pnpm video:verify video.mp4   # checks format and decoding (needs ffmpeg)
```

To preview the video design with made-up data:
`pnpm video:bundle && pnpm exec tsx scripts/render-sample.ts high` (`low`, `none`).

Music and sound effects are not committed: `pnpm dev` and `pnpm build` generate them (or run
`pnpm audio:generate`). The texture and font copies are regenerated with `pnpm assets:generate`.

```
src/app/       pages and API routes
src/server/    GitHub, cache, rate limits and render queue
src/stats/     statistics (no network)
src/video/     Remotion compositions
src/lib/       in-browser rendering
```

## Licenses

- Own code: [MIT](LICENSE).
- Music and texture: generated by [`scripts/generate-audio.ts`](scripts/generate-audio.ts) and
  [`scripts/generate-assets.ts`](scripts/generate-assets.ts) with no third-party samples; distributed under the same MIT license.
- Alfa Slab One, Big Shoulders Display and IBM Plex Mono fonts: SIL Open Font License (texts in
  [`public/fonts`](public/fonts)).
- **[Remotion](https://www.remotion.dev/docs/license) is not MIT.** It is free for individuals,
  non-profits and companies with up to 3 employees. Larger companies need a commercial license to
  deploy GitAsere.

GitAsere is not affiliated with GitHub.
