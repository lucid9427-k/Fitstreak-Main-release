# Rytmo — One step at a time

Rytmo is my browser-based activity tracker for the **FitStreak** challenge in the Ignite AI Buildathon. It helps students see their recent activity, track a weekly target and spot gaps in their routine.

[Open Rytmo on GitHub Pages](https://lucid9427-k.github.io/Fitstreak-Main-release/)

## Try the demo

On a first visit, **Get started** opens Overview. **Take a quick tour** shows how to log a session, find and edit saved entries, set a goal, explore charts and read both weekly alerts. Repeat it from **Settings → Take the tour**.

Choose **Explore demo** on the welcome screen, Overview or Settings. Try nine fictional sessions, including six walks and a comeback. Overview shows 130 of 150 minutes, 4 active days and 87% progress. Add a 20-minute activity to reach the goal. Demo edits, timers, preferences and layout changes stay in memory. **Exit demo** or refresh to return to your saved log. Finish or reset any active session before entering the demo.

**Settings → Add sample data** adds those sessions directly to the current log. **Clear sample data** removes only the built-in entries.

Allow browser storage to keep entries after refreshing. If storage is blocked or full, Rytmo warns you that changes may be lost.

Use made-up data only. This is an educational demo. All tips are general. Rytmo provides no medical advice.

## Screenshots

Both views show the same demo week with 130 active minutes across four days.

**Laptop (1366 × 768)**

[![Laptop Overview with a 14-day activity chain, weekly goal and session timer](docs/overview-1366.png)](docs/overview-1366.png)

**Phone (360 × 800)**

[![Phone Overview with a seven-day activity chain, chart navigation arrows and weekly progress](docs/overview-360.png)](docs/overview-360.png)

## Core features

- **Log a session.** Select a day in the chain or choose **Log an activity**. Expand the optional section for a note and, where applicable, distance or weight. Choose a recent activity or open **More**. Type a duration or adjust the 30-minute default in five-minute steps. Choose the date, activity, duration in whole minutes (2–600), energy after activity (1–5) and an optional note of up to 200 characters.
- **Saved history.** Open Activity log to see the newest dates first. Entries, settings and dashboard order stay in localStorage in this browser on this site. Clearing site data removes them. Open tabs on the same site share the saved log. If another tab changes or deletes the entry you are editing, Rytmo asks you to check the latest version.
- **Edit and delete.** Changes recalculate totals, charts, records and badges. Use **Undo** within nine seconds to restore the last deleted entry.
- **Search and filter.** Combine category, inclusive start and end dates, and a search in activity names or notes. The filtered total reflects matching sessions. If a saved entry falls outside the filters, **Show activity** clears them and takes you to that entry.
- **Weekly goal.** Select the goal ring on Overview or use Settings to change your active-minute target. The dashboard counts today and the previous six local calendar days. It shows total minutes, unique active days, progress, daily minutes and a breakdown by activity.
- **Smart alerts.** One message responds to the time since the latest activity. Another calculates the remaining minutes and suggests a next step. The suggested session opens an editable form.

Open **More insights** under the two weekly alerts for extra activity patterns.

## Walking and running rhythm

Select **Overview → Start a session** and choose **Walking** or **Running**. With sample data loaded, choose Walking, expand **Walking beat**, tap **Enable the beat for this walk**, then **Start timer**. The six sample walks average 10:00 min/km and suggest 120 BPM. Enable the beat before starting or tap **Play beat** while timing. For **Running**, open **Running beat and metronome** and switch between **Beat** and **Metronome** before or during a run. The metronome clicks once per beat at the displayed BPM. Rytmo remembers the running sound on this device. The beat, bass and melody are generated locally with the Web Audio API. Drag the tempo slider from 80 to 210 BPM or use − and + for five-BPM steps. In **Settings → Sound and touch**, adjust beat and metronome volume (70% by default). Changes apply during playback and are saved in this browser. Pausing the timer pauses the beat. Keep the page in the foreground for reliable playback.

Rytmo uses the latest 5–10 sessions with valid distances for the selected activity. Until five personal walks are available, a labelled demo can use the sample walks alone. Personal and sample sessions are never mixed. Walking starts at 110 BPM without history. The walking estimate starts at 120 BPM for 10 min/km and changes by 5 BPM per minute/km, limited to 80–140 BPM. Average pace is total minutes divided by total kilometres. The running tempo is 160 BPM at 6 min/km, increasing by 8 BPM for each minute per km faster, rounded and limited to 120–190 BPM. This estimates a tempo from pace. It does not measure step cadence. Before five runs, the default is 150 BPM.

## Extras

- Select a day or activity bar for the individual sessions. Overview compares consecutive seven-day windows and highlights the busiest day and returns after a break.
- The trophy cabinet opens on All and shows five tiers, the next target and the first qualifying date in the current activity history. The Platinum comeback medal marks a return after at least three full quiet days.
- In Settings, enable sound effects or vibration on supported devices. Both are off by default. Vibration gives short taps when navigating, selecting a day, moving cards, adjusting tempo, using timer controls and saving entries. The session beat has its own control.

- Select a day in the chain to open its log. Phones show the last 7 days and weekly breakdown in one card. Wider screens show 14 days and a separate chart. Streaks always use your full activity history. A comeback marker follows three or more quiet days. **Watch a sample week** in Settings or demo mode shows a fictional week. Select any weekday to jump to it, or change playback speed from 0.5× to 2×.
- Use **Rearrange dashboard** in the desktop sidebar or below the mobile actions, then hold a six-dot handle to rearrange overview cards or tap it to move or reset them. Settings offers two palettes with dark, light and system modes.
- Time a session, pause or resume, then review it before saving. On other tabs, tap the activity in the mini timer to expand its controls. Reloading restores a paused timer. Optional hydration prompts appear every 20 active minutes.
- In Settings, set inactivity reminders for 1–7 whole days, default 2. They appear on Overview when due, including on return after a break. There are no background notifications when the site is closed.
- Optional distances and external loads are checked by activity. See the table below.
- Open Achievements (Trophies on phones) to see milestones for cumulative distance, lifting time, distinct lifting days and consistency. A gain of at least 5% over the previous best speed or load in the same activity earns a personal record badge. Sample entries count until cleared.

## Activity checks

All sessions must last 2–600 whole minutes. Above the time shown, the app asks for confirmation. The speed and weight columns are hard input limits. These are demo settings for catching mistakes. They are not physical limits or training advice.

| Activity | Maximum optional measurement | Confirm above (min) |
| --- | --- | ---: |
| Walking | 9 km/h | 240 |
| Running | 20 km/h | 180 |
| Cycling | 70 km/h | 300 |
| Swimming | 10 km/h | 120 |
| Yoga | Time only | 120 |
| Dancing | Time only | 180 |
| Strength, Weight training | 400 kg | 180 |
| Push-ups, Pull-ups | 100 kg | 60 |
| Squats | 300 kg | 90 |
| Plank | 50 kg | 30 |
| Cricket | Time only | 480 |
| Football | Time only | 150 |
| Basketball | Time only | 120 |
| Badminton | Time only | 120 |
| Tennis | Time only | 180 |
| Sports, Other | Time only | 240 |

Enter distance in km. Swim pace uses minutes per 100 m. Walking and running use minutes per km. Cycling shows km/h. For lifting enter the external load for one rep or hold. Leave it blank for bodyweight exercises.

The [2024 Compendium](https://pacompendium.com/) provides examples for [walking](https://pacompendium.com/walking/), [running](https://pacompendium.com/running/), [cycling](https://pacompendium.com/bicycling/) and [swimming](https://pacompendium.com/water-activities/). Match averages vary with the sport, position and time window. See [team sports](https://pmc.ncbi.nlm.nih.gov/articles/PMC5476778/), [badminton](https://pmc.ncbi.nlm.nih.gov/articles/PMC11897274/) and [basketball](https://doi.org/10.1080/17461391.2020.1838618). The exact thresholds are Rytmo design choices.

## Run and test

Use npm with Node.js 22.12+ or 20.x (at least 20.19). From the repository root, run `npm ci`, then `npm run dev` and open the local address printed by Vite. Run `npm test` for the activity, filter, history, storage, weekly goal, alert, pace, rhythm and achievement tests and `npm run build` to produce the static site in `dist/`.

GitHub Actions tests and builds the main branch, then deploys to GitHub Pages under `/Fitstreak-Main-release/`. No application server, login, API keys, tracking services or remote fonts are required.

### Browser checks

After `npm ci`, run `npm run test:browser`. This builds the site and starts a temporary local preview. Playwright Core uses an installed Microsoft Edge on Windows or Google Chrome on macOS and Linux. To select Chrome in PowerShell, run `$env:RYTMO_BROWSER = "chrome"` first.

The checks use fresh profiles and fictional sessions at 1366 × 768 and 360 × 800. They cover the tour, charts, timer warning, form validation, refresh, filters, editing, deletion and simultaneous saves across tabs. They leave your own browser history and saved log alone.

### Where to find the code

- `src/main.jsx` connects the pages and handles saving and undoing changes.
- `src/ActivityEditor.jsx`, `src/ActivityHistory.jsx` and `src/ActivityTimer.jsx` handle logging, searching and timing sessions.
- `src/StreakHero.jsx` shows the activity chain and editable goal. `src/week.js` calculates the rolling window and alerts.
- `src/log.js` coordinates tabs. `src/activity.js` checks inputs and applies filters.

## Tools and credits

- ChatGPT and OpenAI Codex for planning, implementation, debugging, review and testing. Lovable was used for early prototyping and building the basic skeleton for the app. The dashboard, navigation, activity form, trophy cabinet and settings incorporate ideas from supplied AI Studio code and design references.
- Gemini(Antigravity) for design feedback supplied during review.
- Claude for planning, design, tests and ideas.
- Locally bundled Fontsource Variable packages (`@fontsource-variable/space-grotesk` and `@fontsource-variable/instrument-sans`) for [Space Grotesk](public/space-grotesk-LICENSE.txt) and [Instrument Sans](public/instrument-sans-LICENSE.txt).
- React, React DOM and Scheduler for the interface. See the [runtime license notices](public/THIRD-PARTY-NOTICES.txt).
- Node.js, npm, Vite and @vitejs/plugin-react for development and builds. Prettier for formatting. The lockfile lists transitive dependencies.
- Git, GitHub Desktop, GitHub Actions and GitHub Pages for version control and publishing.
- Node’s test runner, the Codex browser preview, Playwright Core and Microsoft Edge for checks and sample screenshots. Browser checks ran outside the app.
