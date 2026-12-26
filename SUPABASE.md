# Supabase setup

The shared land, terrain registry, character specs and residents are stored in Supabase when configured. World changes and resident additions/removals are synchronized through Supabase Realtime. Resident movement is calculated from a stored route and start time so visitors see the same motion without a continuously running game server.

## Initialize a project

1. Create a Supabase project. In its SQL Editor, run `supabase/001_world.sql` and then `supabase/002_seed_current.sql`.
2. Copy `.env.example` to `.env.local`. Set `VITE_SUPABASE_URL` to the project URL and `VITE_SUPABASE_PUBLISHABLE_KEY` to its publishable key. The legacy anon key also works through `VITE_SUPABASE_ANON_KEY`.
3. Run `npm install` and `npm run dev -- --port 8765`. Open the world at `/` and the studio at `/admin.html`.

The seed contains the local world snapshot, including the World Tree, current tiles and residents. It refuses to run if the world is already initialized. To export a newer local snapshot before initializing a fresh project, run `npm run export:supabase`. Browser-only character specs are copied into the shared library when the studio first opens with Supabase configured. Existing shared specs with the same ID are kept.

## Vercel

Import this project into Vercel using the Vite preset. Set the two environment variables above in the Vercel project settings before building. Use `npm run build` with output directory `dist`. Run the SQL migrations in Supabase before opening the deployed site. Redeploy after changing the environment variables.

Only use the publishable or legacy anon key in the frontend. Never put a secret or service-role key in a `VITE_` variable.

## Development and verification

Without environment variables, Vite development mode retains the previous local file backend. Production builds require Supabase configuration. The local backend is not used by the deployed static site.

Run `npm test` to exercise the SQL migrations and world operations in PostgreSQL using PGlite. Run `npm run build` to build the app. These checks do not connect to a hosted Supabase project.

The shared world currently allows visitors to place land and use the studio. If editing should be restricted to admins, add authentication and change the database write permissions before making the site public.

For very large worlds the current client loads the full tile snapshot on connection. Spatial streaming and bounded change-log retention would be needed as the world grows substantially.
