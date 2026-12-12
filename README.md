# Rytmo — One step at a time.

Rytmo is a browser-based activity tracker built for the FitStreak challenge in the Ignite AI Buildathon. It uses fictional sample entries and browser LocalStorage only. It has no accounts, backend, analytics, or runtime data services.

## Features

- Add and validate activity date, category, minutes, post-activity energy, and optional note.
- Keep history after refresh; edit or delete entries and immediately refresh dashboard totals.
- Search, filter by category, and filter by date range.
- Set a weekly active-minute goal and view active minutes, active days, progress, a seven-day chart, and activity mix.
- See changing data-based alerts, including a date-based inactivity alert.
- Get a small, goal-based next step and open a prefilled activity form without saving automatically.
- Earn local milestone badges for a first activity, active days, and reaching the weekly goal.
- Time a session, pause or resume it, then review its summary in a pop-up card before saving; edit details in the validated activity form.
- Responsive laptop and phone layouts; Light, Dark, and System themes.
- Weekly recap summary.

## Run locally

Install Node.js, run `npm install`, then `npm run dev`. Create a production build with `npm run build`.

## Tools and libraries

- AI assistance: OpenAI Codex (implementation support and code review).
- Libraries: React, React DOM, Vite, and the Vite React plugin.
- Fonts: system font stack; no remote font requests.

List every tool and library you use or change before submitting. Only use made-up activity data in demos and screenshots. Rytmo is not medical advice.
