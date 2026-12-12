# Rytmo — One step at a time

Rytmo is my browser-based activity tracker for the **FitStreak** challenge in the Ignite AI Buildathon. It helps students see their recent activity, track a weekly target and spot gaps in their routine.

[Open Rytmo on GitHub Pages](https://lucid9427-k.github.io/Fitstreak-Main-release/)

## Try the demo

On phones, tap **More** to find Appearance, Achievements and Reminders. Open **Appearance → Add sample data** to load four fictional sessions. With the default goal, Overview shows 130 of 150 minutes, 4 active days and 87% progress. Add a 20-minute session to reach the goal. Clear sample data removes only the built-in entries.

Use made-up data only. This is an educational demo. All tips are general. Rytmo provides no medical advice.

## Screenshots

Both views show the same fictional week.

[![Laptop overview with activity charts and streak](docs/overview-1366.png)](docs/overview-1366.png)

<details>
<summary>Phone overview at 360 pixels</summary>

![Phone overview with weekly progress and alerts](docs/overview-360.png)

</details>

## Core features

- **Log a session.** Choose the date, activity, duration in whole minutes (2–600), energy after activity (1–5) and an optional note of up to 200 characters.
- **Saved history.** Open Activity log to see the newest dates first. Entries, settings and dashboard order stay in localStorage in this browser on this site. Clearing site data removes them.
- **Edit and delete.** Changes recalculate totals, charts, records and badges. Deletion asks for confirmation.
- **Search and filter.** Combine category, inclusive start and end dates, and a search in activity names or notes. The filtered total reflects matching sessions.
- **Weekly goal.** Set a target in active minutes. The dashboard counts today and the previous six local calendar days. It shows total minutes, unique active days, progress, daily minutes and a breakdown by activity.
- **Smart alerts.** One message responds to the time since the latest activity. Another calculates the remaining minutes and suggests a next step. The suggested session opens an editable form.

## Extras

- Select a day in the 14-day streak chain for its log. A comeback marker follows three or more quiet days. Replay sample shows a fictional week.
- Hold a six-dot handle to rearrange overview cards or tap it to move or reset them. Appearance offers two palettes with dark, light and system modes.
- Time a session, pause or resume, then review it before saving. Reloading restores a paused timer. Optional hydration prompts appear every 20 active minutes.
- Set inactivity reminders for 1–7 whole days, default 2. They appear on Overview when due, including on return after a break. There are no background notifications when the site is closed.
- Optional distances use moving minutes to show average walking and running pace in min/km or cycling speed in km/h. Input limits are 18 km/h for walking and 30 km/h for running and cycling. Optional external load for a single lift or hold must be positive and at most 400 kg. These are demo input limits.
- Earn milestones for cumulative distance, lifting time, distinct lifting days and consistency. A gain of at least 5% over the previous best speed or load in the same activity earns a personal record badge. Sample entries count until cleared.

## Run and test

Use Node.js 22.12 or newer and npm. From the repository root, run `npm ci`, then `npm run dev` and open the local address printed by Vite. Run `npm test` for the milestone and celebration tests and `npm run build` to produce the static site in `dist/`.

GitHub Actions tests and builds the main branch, then deploys to GitHub Pages under `/Fitstreak-Main-release/`. No application server, login, API keys, tracking services or remote fonts are required.

## Tools and credits

- ChatGPT and OpenAI Codex for planning, implementation, debugging, review and testing. Lovable was used for early prototyping.
- React, React DOM and Scheduler for the interface. See the [runtime license notices](public/THIRD-PARTY-NOTICES.txt).
- Node.js, npm, Vite and @vitejs/plugin-react for development and builds. The lockfile lists transitive dependencies.
- Git, GitHub Desktop, GitHub Actions and GitHub Pages for version control and publishing.
- Node’s test runner, the Codex browser preview, Playwright Core and Microsoft Edge for checks and sample screenshots. Browser checks ran outside the app.
