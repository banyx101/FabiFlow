# FabiFlow

A full-screen guided player for the Flow60 daily practice, for a laptop or TV.

- **Morning** (20, 30 or 60 minutes): tap massage, face and pressure points, standing and organ massage, strength, stretching, then a 10, 20 or 30 minute meditation.
- **Evening** (15, 20 or 25 minutes): the same 12 stretches, belly breathing lying down, and a lying meditation.
- The clock suggests morning or evening; you can switch.
- Animated cards move on by themselves; reorder moves and set work and rest times in Customize.
- Progress: a calendar of your sessions, streaks and awards, and an optional gentle reminder when you missed days.
- Practise with a friend: send a link and a PIN, and their screen follows your practice.
- Meditation has a soft breathing sound (no music) and works next to Spotify.
- The app is behind a 4-digit PIN on Vercel and saves progress on the server.
- A printable A3 sheet of every move is included: `FabiFlow-printout-A3.pdf` (also a button on the start screen).

Open it at https://fabiflow.vercel.app (PIN protected). The old GitHub Pages address only points there.

The app is `index.html`: plain HTML, CSS and JavaScript, no build step. The PIN gate and the small JSON API for Vercel are in `middleware.js`, `api/` and `lib/`. Run it locally with `APP_PIN=1234 npm run dev`. Project notes for development are in `CLAUDE.md`.

Exercise names and order follow Mike Chang's Flow60 material as researched for personal use; the official program may differ. The figures are illustrations, not medical or coaching advice.
