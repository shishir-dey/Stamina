# Stamina

A mobile-first workout planner. **Today** opens your last selected workout. Pick a training day, rotate the model to see its primary muscle targets, or tap a muscle to see its exercises for the selected day. **Plans** combines the training splits and the library of 413 workbook exercises plus 19 movements from the profile routines. Change splits and add exercises in Plans. The selected day updates Today. The day’s exercises appear first in the library with a checkmark. Each split remembers its selected day.

Under **Plans → Profiles**, choose from 14 people and 25 programmes. All programmes are listed under their profiles. Choose a routine to highlight it and see its exercises. For double sessions, select the day and AM or PM on the same row. The split overview has the schedule and source links. Fixed exercises stay pinned in Today and cannot be shuffled. Where the source specifies only the session focus, Stamina offers editable suggestions. An open target lets you record sets without a prescribed rep count.

## Run

Use Node 22.13 or later. Run `npm ci` and `npm run dev`. Run `npm run check` for TypeScript and `npm run build` for the production site in `dist/`. Run `npx vite preview` to test the production build locally.

Open the HTTPS site once while online, then use Add to Home Screen to install it on a phone. The production service worker caches the app, library and 3D model. Exercise videos and pictures use external links from the source workbook.

Shuffle replaces unpinned exercises for the selected day. All equipment is enabled initially. If there is no matching replacement, that exercise stays in place. Tap **Start workout**, then **Finish workout** to log the day. Leave the sets blank for a basic log or fill in any details you want to keep. Open **History** and select a date to review all workouts logged that day.

Guests use browser storage. **Account → Sign in with Google** uses Supabase Auth. Signing in discards guest data once the account loads successfully. Signed-in workouts require a connection and are saved in Supabase. See the [Supabase setup](supabase/README.md) for Google sign-in and deployment.

A started session keeps a snapshot of its exercises. Later changes apply to the next session. Completing a session advances to the next workout in the split. Rest days are flexible.

## Publish to GitHub Pages

In [Settings → Pages](https://github.com/shishir-dey/Stamina/settings/pages), select **GitHub Actions** as the publishing source. Pushes to `main` run [the Pages workflow](.github/workflows/pages.yml). You can also run it manually from the Actions tab.

The workflow installs locked dependencies, checks TypeScript and builds with the base path reported by GitHub Pages. Only `dist/` is published. To test the project path locally, run `npm run build -- --base /Stamina/` and then `npx vite preview --base /Stamina/`.

## Data and assets

- `app/training.ts` contains five original routines, with IDs matching the workbook. These routines are general starting points for healthy adults.
- `app/profiles.ts` adds the routines from `Gym_Splits_14_Profiles.md`. `app/profile-sources.json` retains the links from the document. Preserve the order of plans and days for saved workout history.
- To repeat the import with Python and openpyxl, run `python3 scripts/exercises.py "/path/to/Exercise Library.xlsx"`. Keep IDs stable so saved sessions and plans continue to reference the same exercises.
- Vite calls `scripts/pack-muscles.ts` to extract every muscular mesh from the original `public/models/atlas.json` and its binary chunks. It preserves every triangle and name. The build ships the compressed muscle layer only. The original atlas does not provide separate geometry for every exercise target, including the latissimus dorsi.
- [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) © The Database Center for Life Science, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [source attribution](public/ATTRIBUTION.md) for the existing atlas conversions. The workout app adds filtering, repacking and highlighting.
- Exercise icons are simplified illustrations. Use the linked demonstrations for movement details.
