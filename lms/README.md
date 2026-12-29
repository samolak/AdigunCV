# Pip's Lagoon (demo)

A coding school for ages 7 and up: 12 playable missions, a 30-week course plan and a teacher dashboard.

Open it with `python3 -m http.server` inside this folder, then visit http://localhost:8000.

| To change | Edit |
| --- | --- |
| Missions, maps and hints | `js/missions.js` |
| The 30-week course | `js/course.js` |
| What the coach says about mistakes | `js/coach.js` |
| Sample learners and parent notes | `js/teacher.js` |

Run the checks with `node tests/check.cjs` (needs Playwright). They play every mission in a real browser.

## What is not real yet

There are no accounts, no live AI, no messages sent and no payments. Learners in the dashboard are invented. Progress is saved only in the browser being used.

Python runs in the browser with [Skulpt](https://skulpt.org) (MIT licence in `vendor/`).
