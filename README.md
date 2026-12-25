# Personal site

Static site, no build step. Edit the HTML and push. GitHub Pages serves it as is.

- `index.html`, `about.html`, `research.html`, `publications.html`, `teaching.html`, `contact.html`
- `plasma.html`, `gravity.html`, `wdm.html`, `nanoparticles.html`: one page per research subject, linked from `research.html`
- `course/`: lecture notes, exercises and laboratory manual of the course on the physics of sensors
- `thesis/`: English, Romanian and Russian translations of the PhD thesis; the French original is on HAL, tel-03969778
- `js/art.js`, `js/paint.js`, `js/models.js`: the moving painting at the top of each page. One brush stroke per star, electron, ion or atom (WebGL 2), 30 frames per second at most, stopped when off screen; without WebGL a still image from `media/*.webp`. Positions of the stars and of the vapour: `data/*.bin`
- `js/stage.js`: shared helpers. Figures show one still state and only move after Run or Play
- `js/contact.js`: the address is drawn as outlines in the page and only assembled when a button is pressed
- `js/trap.js`: electrons captured by a plasma wave that grows slowly
- `js/magic.js`: magic numbers: clusters in a cooling vapour, data in `media/magic.json`
- `tools/md.py`, `tools/render.py`: molecular dynamics and films (`python md.py lj && python render.py lj`, same with `al`)
- `tools/gal.py`: 3D N-body disc galaxy on a cylindrical polar grid; `tools/galspeed.py` measures pattern speeds, `tools/galfilm.py` makes the film.
  `python gal.py '{"tag":"G","N":900000,"T":400,"dt":0.08,"every":1.04,"save":220000,"xi":0.42,"Q":1.2,"groove":1,"Lg":4,"wg":0.4,"beta":-0.8,"amp":0.05}'`

Formulas are pre-rendered SVG (MathJax, STIX Two font), so no script or math font is needed to read them.

Preview locally with `python3 -m http.server`, then open http://localhost:8000.
Fonts: STIX Two Text and IBM Plex Sans, both under the SIL Open Font License.
