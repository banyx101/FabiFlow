# FabiFlow

A full-screen guided player for the Flow60 daily practice, for a laptop or TV.

- **Morning** (20, 30 or 60 minutes): tap massage, face and pressure points, standing and organ massage, strength, stretching, then a 10, 20 or 30 minute meditation.
- **Evening** (15, 20 or 25 minutes): the same 12 stretches, sleep breathing lying down (technique can be changed), and a lying meditation.
- **Breathwork**: guided sessions on their own (relaxation, sleep, focus, stress relief by cyclic sighing, steady breathing, Flow60 belly breathing, natural breathing), led by soft tones and a quiet voice so you can close your eyes. Any of them can also be added to the morning or evening routine in Customize. No breath-hold training, on purpose.
- The clock suggests morning or evening; you can switch.
- Animated cards move on by themselves, in front of a foggy sunrise in the morning and a moonlit sky in the evening.
- Customize: reorder moves, set work and rest times and a recovery pause between stages (5 s by default), or show your own GIF or short MP4 for a move. Your choices are saved for every device; one button resets everything.
- Progress: a calendar of your sessions, streaks and awards, and an optional gentle reminder when you missed days.
- Practise with a friend: send a link and a PIN, and their screen follows your practice.
- Meditation has a soft breathing sound (no music). Paste a Spotify playlist once and its player sits in the corner during workout and meditation.
- The app is behind a 4-digit PIN on Vercel and saves progress on the server.
- A printable A3 sheet of every move is included: `FabiFlow-printout-A3.pdf` (also a button on the start screen).

Open it at https://fabiflow.vercel.app (PIN protected). The old GitHub Pages address only points there.

The app is `index.html`: plain HTML, CSS and JavaScript, no build step. The PIN gate and the small JSON API for Vercel are in `middleware.js`, `api/` and `lib/`. Run it locally with `APP_PIN=1234 npm run dev`. Project notes for development are in `CLAUDE.md`.

Exercise names and order follow Mike Chang's Flow60 material as researched for personal use; the official program may differ. The figures are illustrations, not medical or coaching advice.
