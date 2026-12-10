# CLAUDE.md

Event board and calendar feed for the [JNF] JustForFun alliance in the mobile game Lordrush (server 58). Members view the website and subscribe to the `.ics` feed; officers (R4/R5) keep the schedule current.

## How it works

- `events.json` is the single source of truth. The page and the calendar feed are both generated from it. Never hard-code event data anywhere else.
- `index.html` is a self-contained page (inline CSS/JS; the only outside resources are Google Fonts and the GoatCounter visit counter, dashboard at https://jnf-lordrush.goatcounter.com. Don't add other third-party scripts or trackers without asking). It fetches `events.json` at runtime and computes occurrences in the viewer's time zone.
- `build.mjs` validates `events.json`, writes `_site/events.ics` (RFC 5545, recurring via `RRULE:FREQ=DAILY;INTERVAL=everyDays`; one-offs get no RRULE), and copies the page and data into `_site/`. Node built-ins only, no dependencies; keep it that way.
- `.github/workflows/deploy.yml` runs the build on every push to `main` and deploys `_site/` to GitHub Pages.

## Rules

- All times are UTC, written exactly as `2026-12-04T00:00:00Z`. Most Lordrush events start at 00:00 UTC. The user is in US Eastern time; convert anything he gives in local time (EST is UTC-5, EDT is UTC-4).
- `start` can be any real past or future occurrence; recurrence is computed from it. When an event shows up on a different day than predicted, move `start` to the observed occurrence rather than piling on exceptions.
- `confirmed: false` means the cadence is a best guess borrowed from Kingshot (a very similar game whose schedule matched ours when checked in Dec 2026). Only set `confirmed: true` when the user says he saw it repeat on schedule.
- One-off events: leave out `everyDays`. The event happens once at `start`: no RRULE, no "best guess" tag, and `confirmed` doesn't apply. Use this for events whose cadence we don't know yet (e.g. Castle Battle) and for specific run times R4/R5 pick inside a window.
- Log every sighting in `seen`, a list of UTC start times, kept sorted, no duplicates. Whenever the user reports when an event happened or is scheduled in game, recurring or one-off, add that start time to the event's `seen`. Only log times the user actually reported; never backfill from the predicted schedule. `seen` is how we learn cadence:
  - When a one-off has 2+ sightings, tell the user the gaps and suggest an `everyDays`. Convert it to recurring only when he agrees, and keep the name so the UID stays stable.
  - When a recurring event's sightings match its `everyDays`, suggest setting `confirmed: true`. When they don't match, say so and suggest a new `start`/`everyDays`.
- `window: true` means the game opens a window and R4/R5 choose when to actually run the event inside it (e.g. Viking Vengeance). Don't present windows as "the event runs the whole time".
- Alliance Championship is tracked as its sign-up day only; R4/R5 run the rest.
- `guideGroup` is optional. Events that play the same way at different times (Bear Trap 1 and 2) share it, and get one guide card titled with the group name, with a schedule line and an Add to Google Calendar button per event. Keep the tips on the first event only; others in the group have `guide: []`. Each calendar entry gets the group's combined tips. Event names (and so UIDs) stay distinct.
- Bear Trap guide tips come from the user's own alliance advice, not Lordrush Hub. Don't overwrite them with source material. Same for the Realm Trials troop ratios.
- `scheduleUnknown: true` makes a guide-only entry. It has no `start`/`minutes`/`everyDays`, gets no schedule rows, feed entry or Calendar button, and only shows as a guide card. The build rejects it if times are also present. When the user gives the schedule, remove the flag and add the times in the same change, and keep the name.
- Troop ratios are written Infantry / Cavalry / Archers, in that order.
- `category` is optional and groups events on the page. Allowed values are listed in `categories` in `build.mjs` (currently only `"outpost"`); the build rejects anything else. `"outpost"` events get their own "Outposts" section in `index.html` instead of a guide card, but still appear in the schedule list and "Happening now". A new category needs both a `build.mjs` entry and handling in `index.html`.
- Outposts: `start` is when protection ends, and outpost names are `Outpost protection ends: <name>` (the page strips the prefix in the Outposts section). `minutes` is 1440: the 24 hours the outpost is open to attack ("Vulnerable" in game) after protection ends. Cycle seen in game (Dec 2026 screenshots): 3 days Protected, then 24 hours Vulnerable, then Protected again; a capture during the Vulnerable window restarts the 3 days from the capture time. Outposts are one-offs (no `everyDays`, no `confirmed`) because captures shift the cycle. The page shows Protected (countdown to vulnerable), Open to attack (countdown to protected), then "Waiting for the new timer" once the window has passed. Updating from the in-game Battle > Outpost screen: take the screenshot time (the image's EXIF time is phone-local, Eastern) plus each countdown. A "Protected" countdown gives `start` directly; a "Vulnerable" countdown ends 24h after protection ended, so `start` = that end − 24h. Replace `start` and add it to `seen`. The game shows art and level but not names; same-level outposts with the same art (e.g. Lv 2 Armory and Lv 2 Arsenal) can be told apart by which time fits each one's previous cycle, otherwise ask.
- Keep the UIDs stable (derived from the event name + server). Renaming an event changes its UID, which makes subscribers' calendars drop the old event and add a new one; mention this when renaming.
- Guide text is short, plain, imperative tips, written for new players. A tip may start with a short label of 30 characters or less, followed by ": " (e.g. `Troops: go almost all Archers`). The page shows the label in bold. Avoid a colon in the first 30 characters otherwise. Summarize sources in your own words and put the link in `source`; don't paste copied text. Don't invent mechanics: if you don't know how an event works, leave `guide` empty.

## Before committing

1. `node build.mjs` must succeed (it exits non-zero and names the bad event/field if `events.json` is invalid).
2. Sanity-check `_site/events.ics` for the events you changed.
3. If you changed `index.html`, make sure it still works with no build step (it's served as-is) and on a narrow phone screen.
4. Commit with a message that says what changed in the schedule, e.g. `Viking Vengeance: confirmed every 2 weeks, Tue-Thu`.

Never commit `_site/`.

## Known gaps / ideas

- A recurring event can't have a one-time extra or skipped occurrence. Add a separate one-off event instead, or move `start`.
- Most existing events have no `seen` entries yet. Add them as the user reports sightings.
- All Out's 28-day cadence is a pure guess.
- Realm Trials runs on a schedule, but the user hasn't given it yet (guide-only for now).
