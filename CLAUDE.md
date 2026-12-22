# FabiFlow — project context

FabiFlow is a personal, full-screen guided practice player for Mike Chang's **Flow60** routine. It runs on a laptop or TV, shows one animated card at a time, and moves on by itself.

Two ways it runs:
- **Vercel (main use)**: behind a 4-digit PIN, with progress saved on the server and "practise with a friend". Live at https://fabiflow.vercel.app (project `fabiflow`, team `RAB_tests`, Hobby plan; private Blob store `fabiflow-data`, region iad1).
- **Anywhere else** (GitHub Pages https://banyx101.github.io/FabiFlow/ from `main`, a downloaded file, Claude): the user wants the app usable only through Vercel. `index.html` shows a "FabiFlow has moved" screen (`#moved`) with a button to https://fabiflow.vercel.app instead of the app: at once on `github.io`, `file:` and Claude hosts, and on any other host when `/api/me` is missing. Device-only mode (no server: no PIN, progress in `localStorage`, no invites) still runs on `localhost` / `127.0.0.1` for testing. This only stops casual use: the repo is public, so the code itself can still be read; the PIN protects the data on the server.

This file carries over the context from the Claude chat where the app was designed and built.

## Files

- `index.html` — the whole app: HTML, CSS and JavaScript in one file. No build step, no client dependencies. The only thing it loads from outside is Google Fonts (Inter, Space Grotesk).
- `middleware.js` — Vercel Routing Middleware: every page needs a valid session cookie, otherwise it serves the PIN screen (`lib/pinpage.js`) with status 401. `/api/*` is not matched; the functions check the cookie themselves.
- `api/` — Vercel functions (Web `Request`/`Response`, named `GET`/`POST` exports): `login`, `logout`, `me`, `pin` (change PIN), `progress` (practice log), `room` (friend sync), `settings` (the owner's last settings, `fabiflow/settings.json`, newer `updated` wins), `media` (exercise clips: GET for owner or guest, POST raw body / DELETE owner only, `fabiflow/media/<exercise id>`, GIF/MP4/WebM up to 4 MB because Vercel functions accept at most 4.5 MB).
- `lib/token.js` — HMAC-signed session token in the HttpOnly cookie `ff_s` (Web Crypto, also used by the middleware). `lib/auth.js` — PIN checks (PBKDF2), per-IP lockout, helpers. `lib/store.js` — JSON documents in a **private Vercel Blob store** (`fabiflow/*.json`, reads with `useCache: false`, writes with `ifMatch` retries); without `BLOB_READ_WRITE_TOKEN` it uses JSON files in `./.data` (or `FABIFLOW_DATA_DIR`).
- `scripts/dev.mjs` — local stand-in for Vercel (middleware + api + static files): `APP_PIN=1234 npm run dev` → http://localhost:3000. `.claude/launch.json` (git-ignored) starts it for the browser pane.
- `package.json` — `"type": "module"`, deps `@vercel/blob`, `@vercel/functions` (server only).
- `CLAUDE.md` — this file.
- `README.md` — short overview for people.
- `FabiFlow-printout-A3.pdf` — the 4-page printable sheet (tap massage 1–25, 26–40, strength, stretching + meditation) as a vector A3 PDF, linked from the start screen's "Download printout" button. It was rendered from the Claude Design canvas pages (A4 layout scaled up to A3) with headless Chrome.

Environment variables on Vercel: `APP_PIN` (starting owner PIN; once the PIN is changed in the app its hash lives in `fabiflow/auth.json`, and deleting that file falls back to `APP_PIN`), `SESSION_SECRET` (≥16 chars, signs cookies; changing it logs every device out), `BLOB_READ_WRITE_TOKEN` (added when the Blob store is connected). Never put the PIN in the repo: it is public.

Deploy: `npx vercel deploy --prod --yes` from the repo root with the user's own Vercel CLI login (the Vercel connector has no permission to create or deploy projects in this team). `.vercelignore` uploads only `index.html`, the PDF, `middleware.js`, `lib/`, `api/` and the package files. The project is not Git-connected, so a commit to `main` only updates the GitHub Pages copy. `.vercel/` and `.env.local` (holds the Blob token) are git-ignored.

## What the app does

- **Start screen**: choose **Morning** or **Evening**. The mode is picked from the device clock on every visit (`clockMode()`: 04:00–14:59 → morning, otherwise evening) and marked "Suggested now"; the user can switch. The manual choice is deliberately not saved, so the clock decides each time.
- **Morning** (20 / 30 / 60 min): tap massage 1–25 → face and pressure points 26–32 → standing and organ massage 33–40 → strength (12) → stretching (12), then a meditation picker (10 / 20 / 30 min, not counted in workout time).
- **Evening** (15 / 20 / 25 min): the same 12 stretches → belly breathing lying down → lying meditation (fine to fall asleep). Night theme (`body[data-mode=evening]`), no 3-2-1 countdown beeps, quieter chimes, optional breathing sound during breathing and meditation, ends on a "Good night" screen.
- **Player**: animated figure, name, cue, countdown ring, "Up next", stage progress bar; controls for previous / pause / next / sounds / full screen / exit. Keyboard and TV remote: arrows skip, Space pauses, Esc exits, F full screen.
- **Customize** (per mode): reorder stages and moves, untick moves, set work and rest seconds per move, per stage, default rest between moves, custom total length. Empty boxes use the automatic value.
- **Meditation**: breathing circle (in 4 s, out 6 s), seated figure. Sound = `breathCue()`: one soft low sine (with a quiet octave and fifth, low-passed) that swells and fades over each breath, gliding up on the in-breath and down on the out-breath, silence between. The user explicitly does not want background drones, bowls or music (they use Spotify). Setting `S.tones` + `S.vol`. The same cues follow the breathing text in the evening breathing / lying meditation stages; pausing stops them. Spotify: a pasted playlist / album / track link (on the meditation picker or in Customize) is saved in `S.sp` and becomes one embedded player in the corner (`#spDock`) during the workout (compact, 80 px), meditation and the done screen. The iframe is created once and only moved off-screen (`.away`), never removed or moved in the DOM (that would reload it), so music keeps playing between screens. It sits in the page flow below the screen content (scroll down to it; the user asked that it never covers buttons), except in the player on screens wider than 860 px, where it is fixed beside the controls with space reserved. Links are stored cleaned (`spLink`: no `si`/`utm`/`pi` tracking). The embed plays full songs only when the browser lets Spotify see its login (desktop Chrome signed in to open.spotify.com); iPhone/iPad browsers block that and show "Preview", so the dock has a "Play in the Spotify app" link (the user has Premium). the music button in the player and "Hide music" in meditation toggle `S.spOn`. The user only wants to press play there, not open Spotify each time. Guests get no player.
- **Saved settings**: `localStorage` key `flow60-practice-v1`, shape `{trans, gap, sound, tones, vol, med, sp, spOn, media: {<exercise id>: {t: mime, v: version}}, updated, modes: {morning: {...}, evening: {...}}}`; each stage in `modes[m].st` has `order, off, w, r, sw, sr, g`. `load()` migrates the older single-mode shape into `modes.morning`. Keep the key and ids stable so saved settings keep working. `save()` stamps `updated`, stores locally and (owner) posts to `/api/settings` after 1.2 s; `pullSettings()` on start-up and when the tab comes back takes the server copy if it is newer. So the user's last choices (timings, moves off, clips, Spotify link) come back on every device. Customize → "Reset everything to defaults" (with a confirm) restores `defaults()` but keeps the Spotify link, volume, breathing sound and meditation length, and deletes the clips on the server.
- **Clips**: Customize has "Add clip" per move (hidden `#clipFile` input). A clip replaces the animated figure for that move in the player (`showClip`); it is fetched whole as a blob and shown via an object URL (`#clipImg` / `#clipVid`, muted, looped, paused with the player), which avoids MP4 range requests. The friend's screen gets the owner's `media` map in the room state and loads the same clips.
- **Backdrop pictures**: Customize → "Background pictures" uploads a JPEG/PNG/WebP per mode (media ids `bg-morning`, `bg-evening`, private Blob store like clips, never in the public repo). When set, `renderScenes` shows it (`object-fit:cover` + soft vignette) instead of the drawn scene. The user chose two photos (a foggy sunrise, a moonlit night; the night one is a watermarked stock image, fine for this private use).
- **Clip playback safety**: `clipWatch()` (every frame in the player) restarts a clip that stalled or ended, since some TV/Safari builds ignore `loop`; a clip that fails to decode (`error`, e.g. iPhone HEVC .mov) is marked bad for the session and the animated figure shows instead of a black box.
- **Backdrops** (`sceneSVG`, `renderScenes`): morning = calm sunrise over a field with drifting fog (after a photo the user shared), evening = moon, twinkling stars, dusk glow over dark hills. Pure SVG gradients, no filters (cheap on TVs); only fog and stars animate. They sit in `.scene` layers behind the figure only (home hero panel, player figure panel, meditation screen at 55% opacity), never behind text panels. The figure's floor is translucent so the field shows.

- **iPhone sound**: Safari only plays Web Audio after a tap and can suspend/"interrupt" it, so `unlockAudio()` runs on every touch/click/key (resume + a 1-sample buffer) and the context is resumed when the tab comes back. iOS also mutes web sounds with the ring/silent switch: the iPhone-only option "play sounds even when the silent switch is on" (Customize and meditation picker, `localStorage` `fabiflow-ios-loud`, per device, not synced) sets `navigator.audioSession.type = 'playback'` (iOS 17+) or plays a silent looping `<audio>` on older iOS. Off by default because the playback session can pause music from other apps (Spotify app).
- **Timers** run on real elapsed time (`logic()` on a 250 ms interval and on every frame; `tickPlayer` carries leftover time across steps), so a background tab or a slow TV catches up. Drawing stays on `requestAnimationFrame`. Work time is at least 3 s.
- **TV / old browsers**: every `dvh` has a `vh` fallback before it; no `inset`, `aspect-ratio`, `replaceChildren`, `??` or `?.` in `index.html` (older TV Chromium). Missing `dvh` support was the likely cause of the "half the screen" TV problem (the player's figure panel collapsed).
- **PIN**: owner PIN (starts as `APP_PIN`), keypad screen, "Remember this device" (1-year cookie, otherwise 12 h and a browser-session cookie). 5 wrong tries per IP → lockout 1 min, doubling, max 1 h (`fabiflow/attempts.json`). "Lock this device" and "Change PIN" are on the Progress screen. Changing the PIN does not log out other remembered devices.
- **Progress**: sessions `{id, day, mode: morning|evening|med, planned, done, full, at}`; `day` is the local date shifted by −4 h, so a session after midnight counts for the evening before. Stored local-first in `localStorage` `fabiflow-progress-v1` and merged with `fabiflow/progress.json` on load and after each session (union by id; `prefs.reminders` wins by `updated`). A session counts toward streaks/awards when at least half was done (meditation: 5 min or the full sit). Streak = consecutive counted days ending today or yesterday. Awards (`AWARDS`) are derived from best streak, total counted sessions and days with both morning and evening. Progress screen: tiles, month calendar (dots per mode, faded = partial), awards, recent sessions, reminder toggle.
- **Missed-day reminder** on the start screen when the last counted day is before yesterday and nothing is done today; "Not today" hides it for the day, "Turn off these reminders" sets `prefs.reminders = false` (synced; back on under Progress). The user asked for this option because reminders can feel stressful: keep the tone gentle.
- **Practise with a friend**: the owner creates a room (`fabiflow/room.json` points to it so all owner devices see it; `fabiflow/rooms/<code>.json` holds a hashed per-invite 4-digit PIN, 12 h expiry, and the latest player state). Invite = link `/?join=<code>` + that PIN; the friend gets a guest cookie scoped to that room and cannot see the owner's progress. The owner's app sends its state (`roomState()`: screen, plan as ids and times, step, phase, seconds left, paused) on every change plus a 15 s heartbeat; the friend polls every 2 s, corrects for clock offset with the server time, and replays elapsed time locally, so both timers match to the second. The friend has no play/pause/skip; X or Esc stops following. The friend's "seen" ping goes to a separate blob so it never overwrites the state.

## Timing rules

- Stage shares of total time: morning `tap .30, face .08, stand .12, str .20, stretch .30`; evening `stretch .45, ebreath .35, emed .20` (`MODES[*].shares`).
- Per move: slot = stage time / moves on. Rest between moves defaults to 3 s (`S.trans`).
- Recovery between stages: the rest after the last move of each stage is `gapAfter(id)` = the stage's own `g` or `S.gap` (default 5 s; user asked for this, e.g. between strength and organ massage). The player shows "Recover before the next part · Next part: <stage>".
- Strength: work = 2/3 of the slot, rest = 1/3 → exactly 40 s work / 20 s active rest at 60 min; scaled down for shorter workouts (user asked for 40/20; scaling was chosen so 20 min still fits — can be overridden in Customize).
- Lying meditation has no rest after it. The last move of a plan has rest 0. A 5 s "Get ready" runs first.

## Animation system (in `index.html`)

- **Coordinate world**: 200 × 200 units, floor at y = 190. Standing hip at (100, 110).
- **Rig**: `frame(p)` builds the torso from hip position `x, y`, torso angle `t` (degrees, 0 = upright), head tilt `h`, torso length scale `tl`; view `v: 'front' | 'side'`, facing `f: ±1`. Limbs are 2-bone IK (`ik`, arms 30 + 28 × `af`, legs 41 + 41). `af` shortens arms to fake foreshortening (face moves use 0.58).
- **Poses are targets**, not angles: each key gives hand targets `hl, hr` and foot targets `fl, fr`, plus elbow/knee bend preferences `bl, br, kl, kr` (`out`, `down`, `up`, `fwd`, `back`).
- **Exercises**: `E(stage, number, name, cue, period, keys, opts)`. `opts.view` = camera viewBox (`VS` standing, `VF` face close-up, `VL` floor, `VSEAT` seated, `VTOP` top-down lying), `taps` = ripple points, `hold` = pause at each key (stretches .4), `smooth` = Catmull-Rom loop for circles, `breath` = shows Breathe in / out, `mat`, `top`.
- **Motion**: cosine easing between keys, Catmull-Rom for `smooth`, small breathing on every pose, blinking, IK elbow/knee continuity by choosing the joint nearest the interpolated key joints. Between exercises the view glides (`View.setEx` blends the previous pose and the viewBox over 0.7 s; different views crossfade).
- **Character**: male, short dark hair, coral T-shirt, dark joggers, white shoes, dark outlines (`C` colours in the `Fig` class). Earlier versions used a female figure; the user asked for a male persona with better-flowing movement.
- `prefers-reduced-motion`: figure is static with a faint ghost of the second key; no camera glide.

To check poses, the earlier workflow rendered a grid of `View`s with `poseAt(ex, u, 0)` for u = 0 and 0.5 for every exercise; any pose edit should be checked that way.

## Content and sources (from research in the chat)

- Flow60 has four parts: Tap Massage, Strength Training, Stretching, Breathwork and Meditation (flow60.com, alexandregagnard.com/flow60). The practice is meant to be done every morning and evening.
- Tap massage moves 1–40 and their order come from the user's notes on the official beginner practice video (youtube.com/watch?v=g4YfdzOw9EA). The official program may number or order some moves differently.
- Strength (12): push-ups, prone cobra, burpee, pike push-up, squats, lunges, leg raise, run in place, kicks, strikes, jumps, plank — from Mike Chang's posts on his 12 daily exercises; flow60.com/challenge calls part 2 "12 foundational strength exercises".
- Stretches (12): forward fold, pancake split, right / left leg stretch, side bend right / left, pigeon right / left, twist right / left, double knee to chest, plow — from Mike Chang's posts; he also presents them as a bedtime routine. Plow carries a caution for sensitive necks.
- Evening routine: Mike Chang's podcast "Body Over Mind" ep. 049 ("3 Must-Do Things Before You Sleep", buzzsprout.com/2049539/15210824) gives stretching (~5–10 min), breathing lying down (5+ min: belly breathing in and out of the mouth, then exhale fully and hold, then normal nasal breathing) and lying meditation, about 15–20 min in all. He does not explicitly exclude tapping and strength; leaving them out is our reading plus general sleep advice against intense exercise before bed.
- Figures are illustrative; side bends and twists in particular are interpretations of named moves.

## Related things made in the chat (outside this repo)

- The printable sheet's editable source is a Claude Design canvas (4 A4 artboards); the PDF in this repo is the A3 export of it. The printout figures are the simpler stick-figure style, not the app's animated character.
- A Claude artifact copy of the app ("Flow60 daily practice"), kept identical to `index.html`.

## Open items

- The PIN protects the Vercel copy server-side (the earlier StatiCrypt idea is dropped). The GitHub Pages copy only shows the "moved" screen (Dec 2026); the printout PDF is still downloadable there.
- Vercel Blob usage: a friend session polls about 1,800 reads an hour; fine for occasional use, watch it on the Hobby plan.
- Wake lock may be refused by some browsers; the screen can still dim.

## Working rules for this repo

- Keep the app a single self-contained `index.html` (the server parts live in `middleware.js`, `api/`, `lib/`). Plain JS, no bundling or minifying.
- Run a syntax check on the script after edits, and look at the page (start screen, player, customize, meditation, progress, both modes, a friend following in a second tab on 127.0.0.1) with `npm run dev` before deploying. Check a TV size (1920×1080 and 960×540) too.
- Push only when the user asks for an update to go live.
