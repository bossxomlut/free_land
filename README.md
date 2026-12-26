# World Land

A shared 3D world built with Three.js and Vite. Visitors can extend the land, select terrain and watch residents move through the world. The character studio at `/admin.html` supports importing specs, previewing models and managing residents.

## Run locally

```sh
npm install
npm run dev -- --port 8765
```

For the shared Supabase backend and Vercel deployment, follow [SUPABASE.md](SUPABASE.md). Without Supabase configuration, development mode uses the local file backend.

## Character models

The 3D models and rigs are in `src/characters`, with sculpt assets in `public/characters`.

## Checks

```sh
npm test
npm run build
```
