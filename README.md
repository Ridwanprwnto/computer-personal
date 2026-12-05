# Ridwan OS 95 — Portfolio & Blog

A personal portfolio and blog styled as a Windows 95 desktop. Every page is rendered inside a simulated desktop window ("Ridwan OS 95"); SvelteKit routes still exist for SEO, deep links, and direct navigation.

Built with SvelteKit 3, Svelte 5 (runes), Tailwind CSS 4, and `marked` for Markdown articles. Deployed with `@sveltejs/adapter-vercel`.

## Getting started

Dependencies are installed with Bun:

```sh
bun install
bun run dev
```

Open `http://localhost:5173`.

## Scripts

| Command               | Description                                          |
| --------------------- | ---------------------------------------------------- |
| `bun run dev`         | Start the Vite dev server                            |
| `bun run build`       | Build the production app for Vercel                  |
| `bun run preview`     | Preview the production build locally                 |
| `bun run check`       | Run `svelte-kit sync` and `svelte-check`             |
| `bun run check:watch` | Run type checks in watch mode                        |
| `bun run lint`        | Check formatting with Prettier and lint with ESLint  |
| `bun run format`      | Format the repository with Prettier                  |
| `bun run test:unit`   | Run Vitest in watch mode                             |
| `bun run test:e2e`    | Install Playwright browsers and run end-to-end tests |
| `bun test`            | Run unit tests once, then end-to-end tests           |

## Configuration

Site metadata (name, description, social links, contact details) lives in `src/lib/config/site.ts`. Navigation titles, icons, and desktop shortcuts live in `src/lib/config/navigation.ts`.

The canonical origin used for canonical URLs, Open Graph tags, `robots.txt`, and `sitemap.xml` is read from the `VITE_SITE_URL` environment variable, falling back to `https://ridwanpurwanto-pc.vercel.app`:

```sh
VITE_SITE_URL=https://your-domain.example bun run build
```

## Content

- Profile and skills: `src/lib/data/profile.ts`
- Projects: `src/lib/data/projects.ts`
- Certifications: `src/lib/data/certifications.ts`
- Blog articles: Markdown files in `src/lib/content/posts/`
- Music playlist: `src/lib/data/music.ts` — set `playlistUrl` to your SoundCloud playlist permalink; the Music Player app streams it through the official SoundCloud Widget API (no API key needed)
- Video playlist: `src/lib/data/videos.ts` — set `playlistUrl` to your public YouTube playlist. The Video Player reads the live playlist through the server endpoint `/api/videos` (keyless Atom feed), so videos added on YouTube appear automatically, up to the 15 most recent entries. The same endpoint reads durations from the public playlist page, so every row shows its time as soon as the player opens; playback still fills in any duration the page does not expose. The static list in that file is only a fallback. Videos play through the official YouTube IFrame Player API on `youtube-nocookie.com`, and nothing is requested from Google by the browser until the viewer presses Play (click-to-load facade)

Add a new article by creating `src/lib/content/posts/<slug>.md` with frontmatter:

```markdown
---
lang: 'id'
title: 'Article title'
publishedAt: '2026-04-19'
summary: 'Short description.'
tags: 'Tag1, Tag2'
---

Article body in Markdown.
```

Posts are loaded eagerly, sorted by `publishedAt` (newest first), rendered with `marked`, and exposed via `getAllPosts()` / `getPost()` from `src/lib/data/posts.ts`. The article route, blog index, Start menu, and sitemap pick them up automatically.

## Project structure

- `src/routes/` — pages, SEO metadata, `robots.txt`, `sitemap.xml`, and the error page.
- `src/lib/components/desktop/` — window manager, taskbar, Start menu, boot/shutdown screens, and dialogs.
- `src/lib/components/apps/` — content apps rendered inside desktop windows.
- `src/lib/stores/` — runes-based desktop and settings state (persisted in `localStorage`).
- `src/lib/styles/win95.css` — hand-written Windows 95 styling.
- `tests/` — Playwright end-to-end tests.

## Testing

Unit tests live beside the source (`*.spec.ts`); browser component tests use Vitest with Playwright. End-to-end tests live in `tests/portfolio.e2e.ts`. Playwright is configured to start the dev server with Bun.

## Deployment

Push to Vercel. The project uses `@sveltejs/adapter-vercel`; set `VITE_SITE_URL` in the Vercel project settings to the production origin (no trailing slash required).
