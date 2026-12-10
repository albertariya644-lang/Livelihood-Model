# Field Progress Tracker

Multi-project, FIA-wise progress dashboard (starts with the Breeding Buck Entrepreneur model). Everything runs on Netlify: no Google Sheet, no extra service.

## Publish
1. `git init && git add . && git commit -m "Field tracker"`
2. Create an empty GitHub repo, then `git remote add origin <url> && git push -u origin main`
3. Netlify > Add new site > Import from Git > pick the repo. Build command: none. Publish directory: `.` (netlify.toml sets this). Netlify installs `@netlify/blobs` automatically from package.json.

## How sharing works
- Data is stored in Netlify Blobs through the function `netlify/functions/data.mjs`. Every signed-in user reads and writes the same data, and the dashboard refreshes every 30 seconds.
- The function checks the login on the server, so the data cannot be read without signing in.
- Optional hardening: in Netlify > Site configuration > Environment variables set `TOKEN_SECRET` (long random text). To change the login, set `LT_USER_HASH` and `LT_PASS_HASH` to the SHA-256 of the lower-case user id and of the password.
- Local testing: `npm i -g netlify-cli && netlify dev`.

## Pages
- **Overview**: all livestock projects side by side.
- **Dashboard**: milestone completion, target vs actual by stage, and stage-wise entrepreneur / farmer / animal coverage.
- **FIAs**: scorecard of every FIA against every stage.
- **Timeline**: milestones grouped by target week, with overdue and due-soon alerts.
- **Update**: enter the target week and numbers, then the actual date and numbers, by FIA or by stage.
- **Setup**: stages, FIAs, new projects (templates), CSV export, JSON backup.

Every stage keeps its own numbers. Stages are never added together, and a later stage cannot exceed the stage before it.
Data is kept in a new store (`tracker2`), so entries from the earlier version are not shown.
