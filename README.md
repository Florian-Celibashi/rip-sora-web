# RIP Sora 1.0 Gallery

Sora-style media wall that loads every image/video from a folder, displays in a randomized irregular grid, and autoplays videos silently.

https://rip-sora-web.vercel.app

## Local use

```bash
cd /Users/florian/GitHub/rip-sora-web
npm run build
```

The project reads source media from:

1. `./RIP Sora 1.0` (default)
2. a custom path passed to `sync-media`

`npm run build` regenerates `media/manifest.json` and static media assets from that folder.

## Prepare deploy snapshot

```bash
cd /Users/florian/GitHub/rip-sora-web
npm run sync-media
```

This copies all supported image/video files into `./media` for deployment.

## Deploy

```bash
cd /Users/florian/GitHub/rip-sora-web
npm run deploy
```

`npm run deploy` automatically runs `build` (which runs `sync-media`) first.
