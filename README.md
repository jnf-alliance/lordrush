# [JNF] JustForFun — Lordrush event board

Event schedule and how-to-play guides for our alliance on server 58.

- **Website:** `https://<your-github-username>.github.io/<repo-name>/`
- **Calendar feed:** `https://<your-github-username>.github.io/<repo-name>/events.ics`

Members subscribe to the feed once (buttons on the website). When the schedule changes here, their calendars update on their own. Google Calendar can take several hours to pick up changes, so post last-minute changes in alliance chat too.

## Editing events (officers)

Everything comes from **`events.json`**. Edit it on GitHub (open the file, tap the pencil icon, then **Commit changes**). The site and calendar rebuild automatically in about a minute.

Each event looks like this:

```json
{
  "name": "Bear Trap 1",
  "start": "2026-12-04T00:00:00Z",
  "everyDays": 2,
  "minutes": 30,
  "confirmed": true,
  "reminderMinutes": 15,
  "cadence": "Every 2 days at 00:00 UTC, 30 minutes",
  "source": "https://lordrushhub.com/events/bear-hunt/",
  "guide": ["Tip one.", "Tip two."]
}
```

| Field | Meaning |
|---|---|
| `name` | Event name shown everywhere |
| `start` | Any one real start time, **in UTC**, written exactly like `2026-12-04T00:00:00Z` |
| `everyDays` | How often it repeats, in days (2, 7, 14, 28…). Leave it out for a **one-off** event that happens once at `start` |
| `seen` | Optional log of times we've actually seen the event (or seen it announced) in game, in UTC: `["2026-12-05T14:00:00Z"]`. Add each new sighting so we can work out how often it repeats |
| `minutes` | How long it lasts (30 = half hour, 1440 = 1 day, 10080 = 1 week) |
| `confirmed` | `true` once we've seen it repeat on schedule; `false` shows a "best guess" tag |
| `scheduleUnknown` | Optional. `true` for an event whose schedule we don't know yet: leave out `start`, `everyDays` and `minutes`, and it shows only as a how-to card (not in the schedule or calendar). Remove it once you add the times |
| `guideGroup` | Optional. Events with the same `guideGroup` share one card in "Events and how to play", titled with the group name (e.g. Bear Trap 1 and 2 → one "Bear Trap" card). Put the tips on the first event and leave the others' `guide` empty. Schedule and calendar still list each event separately |
| `category` | Optional. Groups the event on the page. `"outpost"` puts it in the **Outposts** section instead of the guide cards (it still shows in the schedule and "Happening now"). Leave it out for normal events. |
| `window` | Optional. `true` means the event can be run any time in this period, at a time R4/R5 pick |
| `reminderMinutes` | Optional calendar alert before it starts |
| `cadence` | Plain-English schedule shown on the page |
| `source` | Optional link to a full guide |
| `guide` | Short how-to-play tips. Start a tip with a short label and a colon (`Troops: ...`) to show the label in bold |

**Fixing a wrong guess:** if an event shows up on a different day than the board says, change its `start` to the real start time and adjust `everyDays`. Set `confirmed` to `true` once it's right. Add the real time to `seen` too.

**New event, unknown schedule:** add it as a one-off (no `everyDays`) and log the time in `seen`. Once it has shown up two or three times, the gaps between the `seen` times tell you its `everyDays`.

**Outpost timers:** each outpost is an event with `"category": "outpost"`, and its `start` is when protection ends. `minutes` is 1440: after protection ends, the outpost is open to attack ("Vulnerable") for 24 hours, then protected again for 3 days. A capture restarts the 3 days, so outposts have no `everyDays`; once the window has passed the site shows "Waiting for the new timer". To update, take the countdown from Battle > Outpost and add it to the time you read it, in UTC. A **Protected** countdown gives `start` directly. A **Vulnerable** countdown is when protection comes back, so `start` is 24 hours before that. Add the new `start` to `seen` too.

If the build fails (red X on the Actions tab), open the run and read the error. It names the event and field with the problem. The usual cause is a missing comma or quote in `events.json`.

## Building locally (optional)

```
node build.mjs
```

Output goes to `_site/`. No dependencies needed.
