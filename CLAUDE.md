# FabiFlow — project context

FabiFlow is a personal, full-screen guided practice player for Mike Chang's **Flow60** routine. It runs on a laptop or TV, shows one animated card at a time, and moves on by itself. It is hosted on GitHub Pages at https://banyx101.github.io/FabiFlow/ from the `main` branch, root folder.

This file carries over the context from the Claude chat where the app was designed and built.

## Files

- `index.html` — the whole app: HTML, CSS and JavaScript in one file. No build step, no dependencies. The only thing it loads from outside is Google Fonts (Inter, Space Grotesk).
- `CLAUDE.md` — this file.
- `README.md` — short overview for people.
- `FabiFlow-printout-A3.pdf` — the 4-page printable sheet (tap massage 1–25, 26–40, strength, stretching + meditation) as a vector A3 PDF, linked from the start screen's "Download printout" button. It was rendered from the Claude Design canvas pages (A4 layout scaled up to A3) with headless Chrome.

Deploy = commit to `main`; Pages rebuilds in a minute or two.

## What the app does

- **Start screen**: choose **Morning** or **Evening**. The mode is picked from the device clock on every visit (`clockMode()`: 04:00–14:59 → morning, otherwise evening) and marked "Suggested now"; the user can switch. The manual choice is deliberately not saved, so the clock decides each time.
- **Morning** (20 / 30 / 60 min): tap massage 1–25 → face and pressure points 26–32 → standing and organ massage 33–40 → strength (12) → stretching (12), then a meditation picker (10 / 20 / 30 min, not counted in workout time).
- **Evening** (15 / 20 / 25 min): the same 12 stretches → belly breathing lying down → lying meditation (fine to fall asleep). Night theme (`body[data-mode=evening]`), no 3-2-1 countdown beeps, quieter chimes, optional gentle tones during breathing and meditation, ends on a "Good night" screen.
- **Player**: animated figure, name, cue, countdown ring, "Up next", stage progress bar; controls for previous / pause / next / sounds / full screen / exit. Keyboard and TV remote: arrows skip, Space pauses, Esc exits, F full screen.
- **Customize** (per mode): reorder stages and moves, untick moves, set work and rest seconds per move, per stage, default rest between moves, custom total length. Empty boxes use the automatic value.
- **Meditation**: breathing circle (in 4 s, out 6 s), seated figure, built-in Web Audio tones with volume. Spotify: a pasted playlist / album / track link becomes an embedded player in the corner when the page is NOT inside Claude's sandbox (`canEmbed` checks the hostname); inside Claude it falls back to an "Open Spotify" link.
- **Saved settings**: `localStorage` key `flow60-practice-v1`, shape `{trans, sound, tones, vol, med, sp, modes: {morning: {...}, evening: {...}}}`. `load()` migrates the older single-mode shape into `modes.morning`. Keep the key and ids stable so saved settings keep working.

## Timing rules

- Stage shares of total time: morning `tap .30, face .08, stand .12, str .20, stretch .30`; evening `stretch .45, ebreath .35, emed .20` (`MODES[*].shares`).
- Per move: slot = stage time / moves on. Rest between moves defaults to 3 s (`S.trans`).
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

- **PIN protection was started and then paused by the user.** Constraints found: GitHub Pages on a free plan is public and the repo must be public, so real access control needs another host (e.g. Cloudflare Pages + Cloudflare Access). The drafted approach was a StatiCrypt-style gate: the app encrypted with AES-GCM, key from PBKDF2-SHA256 over the PIN, a keypad PIN screen with "Remember this device", and a "Lock this device" button in the app. A short numeric PIN can be brute-forced offline by a determined person, and earlier commits in this public repo still contain the unencrypted app unless history is rewritten (destructive; needs the user's explicit go-ahead). Do not resume this without the user asking.
- Wake lock may be refused by some browsers; the screen can still dim.

## Working rules for this repo

- Keep it a single self-contained `index.html` unless the user asks otherwise. Plain JS, no bundling or minifying.
- Run a syntax check on the script after edits, and look at the page (start screen, player, customize, meditation, both modes) before pushing.
- Push only when the user asks for an update to go live.
