<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Game rules (XP, levels, streaks, cart, checkout) live as pure functions in `src/lib/game/engine.ts` with tests in `engine.test.ts`; UI calls them only through `src/lib/game/store.ts`, which adds sound/animation side effects. Why: keeps rules testable and effects in one place.
- Catalog content (categories, micro tasks, plans, levels, achievements, contact) lives in `src/lib/game/data.ts`. Why: single source for copy and prices.
- Player progress lives in localStorage as a device cache and, when signed in, is saved as one JSON row per user in `player_progress` via `src/lib/account/sync.ts` (debounced upsert; guest progress is joined with `mergeProgress` in `engine.ts` on first sign-in; another account's device copy is never merged). Profiles (`profiles` table, private `avatars` bucket with signed URLs) load through the same module. Why: progress follows the user across devices without rewriting the game rules.
- UI sounds are synthesized with Web Audio in `src/lib/game/sound.ts` (no audio files). Why: zero assets, instant playback.
- AI recommendations go through `src/lib/ai/recommend.functions.ts` (validated server function) → `recommend.server.ts` (Lovable AI Gateway, Responses API, structured output). The model only writes task text; XP values and unlock rules stay in `engine.ts`. Why: players can't get XP from model output, and prompts/keys stay server-side.
