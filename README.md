# Me Time

A short, dark browser game about fatherhood. Your son is finally asleep. You have 25 seconds.

Play it: https://maciossek.github.io/dystopian-fatherhood/ (about 10 minutes, best with sound, in the dark)

Runs on phones and desktop. Plain JavaScript, no build step: every pixel and every sound is generated in code. Progress is kept in the browser.

- `index.html`, `style.css`: page, touch controls, title and end card
- `src/main.js`: loop, camera, lighting pass, input, moving from night to night
- `src/night.js`: what all nights share: timers, speech, walking, the question
- `src/night1.js` to `src/night7.js`: script, rules and scenery of each night
- `src/flat.js`, `src/art.js`, `src/people.js`: the flat and everyone in it
- `src/gfx.js`: software renderer and font
- `src/audio.js`: synthesised sound

Run it locally with any static server, for example `python -m http.server`, then open http://localhost:8000. Add `?night=3` to jump ahead (1 to 7, contains spoilers).
