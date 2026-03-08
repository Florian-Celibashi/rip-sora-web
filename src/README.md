# RIP Sora 1.0 Gallery

Sora-style media wall that loads every image/video from a folder, displays in a randomized irregular grid, and autoplays videos silently.

## Local use

```bash
cd /Users/florian/GitHub/rip-sora-web
npm run dev
```

The API checks these directories in order:

1. `MEDIA_DIR` env var (if set)
2. `/Users/florian/Desktop/RIP Sora 1.0`
3. `./media`

So on this machine, new files dropped into `/Users/florian/Desktop/RIP Sora 1.0` are detected automatically.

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

`npm run deploy` automatically runs `sync-media` and `build` first.
