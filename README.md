# Me Time

A short, dark browser game about fatherhood. Your son is finally asleep. You have 25 seconds.

Runs on phones and desktop. Plain JavaScript, no build step: every pixel and every sound is generated in code.

- `index.html`, `style.css`: page, touch controls, title and end card
- `src/main.js`: loop, camera, lighting pass, input
- `src/night1.js`: rules and script of night 1
- `src/art.js`: the flat and the people
- `src/gfx.js`: software renderer and font
- `src/audio.js`: synthesised sound

Run it locally with any static server, for example `python -m http.server`, then open http://localhost:8000.
