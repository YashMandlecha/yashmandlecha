# yashmandlecha.com: handoff notes

Personal site of Yash Mandlecha (physics and computational mathematics PhD candidate, Michigan State).
Plain HTML, CSS and JavaScript. No build step, no framework, no dependencies.
This repository is public, so keep private information out of this file too.

## Run it
    python3 tools/serve.py
Open http://127.0.0.1:8765. Links between pages need this server; they do not work when files are opened directly.

## Pages
| File | What it holds |
|---|---|
| `index.html` | Introduction over a faint mountain photo, project list, a strip of artwork |
| `research.html` | One `<article class="proj">` per project, then publications. The Talks section is commented out for now (Yash's choice); talks are on the CV |
| `cv.html` | Full CV, with `@media print` rules |
| `blog.html`, `blog-not-all-classrooms.html` | Blog index and one essay |
| `art.html` | Gallery |
| `index_old.html`, `blog_old.html` | Pre-2026 pages, unused and unlinked, kept at the owner's discretion |

## Assets
| File | Role |
|---|---|
| `assets/style.css` | All styles. Two themes: glacier by day, midnight from 18:00 to 06:00 visitor time, set by the small script in each `<head>` |
| `assets/flow.js` | Research page, first figure: XY-model gradient flow, precomputed then scrubbed by the slider |
| `assets/figures.js` | The other five research figures: RG flow, moments, higher-derivative propagator (free theory), four phase transitions (Ising, Potts, clock, phi^4), Casimir. Transparent, coloured by theme. Textbook formulas or toy simulations, never research data |
| `assets/blog.js` | Claps, comments, subscribe; all use the script in `tools/newsletter/` |
| `assets/analytics.js` | Google Analytics (`G-NRBYRV9L8V`, Yash's property), public host name only, no cookies in the EEA, UK or Switzerland. |
| `assets/greeting.js` | Time-of-day greeting on the home page |
| `assets/img/` | Optimised images actually served; `bg-*` are the faint page backgrounds, `thumb-*` the home page previews (`-night` versions for evening). `mark.png` is Yash's own यश lettering: **art page only**, by his request |
| `assets/*.jpg` | Full-size originals. Do not link these from pages |

`script.js`, `search.js`, `site-search.js` and `search-index.json` belong to older versions and are not loaded.

## Common edits
- **Links between pages:** leave out `.html` (`href="blog"`, home is `href="/"`). GitHub Pages and `tools/serve.py` both serve them.
- **Header, footer or `<head>`:** repeated in all six live pages. Change every one.
- **Phones:** check every change at 320, 390 and 844x390. On touch screens standalone links and sliders are 44px tall (`pointer:coarse` in `style.css`). Keep "Lee–Wick" and "q-state" joined with a word joiner (U+2060).
- **CSS or JS:** raise the `?v=` number in all six pages so browsers fetch the new file.
- **New project:** add an `<article class="proj" id="...">` in `research.html`, a row in `index.html`, and an entry in `cv.html`. Use `<span class="now">` for ongoing work.
- **New paper:** `research.html` (Publications) and `cv.html` (Publications).
- **New artwork:** `cwebp -q 80 -resize 1000 0 assets/artN.jpg -o assets/img/artN.webp`, then add a `<figure>` with title and medium. Titles come from Yash; do not invent them.
- Update the "Updated ..." line in `cv.html` whenever the CV changes.

## Content rules
1. Facts come from Yash's CV or the public record (arXiv, INSPIRE, journal pages). Never invent results, dates, titles or awards.
2. **Unpublished work stays off the site** until Yash approves it, including anything seen in private repositories or collaboration notes.
3. No phone number. The PDF CV contains one, so do not upload that file as is.
4. Illustrations must say they are illustrations.
5. Plain, first-person, short sentences. No slogans.
6. Push or publish only with Yash's approval.

## Image rights
| File | Source |
|---|---|
| `bg-mountains`, `portrait` | Yash's own photo |
| `art*` | Yash's own artwork |
| `bg-chalk`, `bg-tower`, `bg-tracks`, `bg-starry` | Made from the images on the earlier site. Source not recorded: ask Yash before reusing them elsewhere |
| `icon.svg`, `icon.png` | Browser and phone icon only, not beside the name (Yash's choice). Atom from Lucide, ISC License (`LICENSE-lucide.txt`, keep it). `icon.png` is a 180px copy for phones |
| `alt-tower` | Rights-clear spare: Wikimedia Commons `Beaumont_Tower_10_2007_BR.jpg` by Subterranean, public domain |
| `alt-equations`, `alt-tracks` | Rights-clear spares generated for this site. Transparent masks: use them the way `.chalk` does |
| `alt-aurora` | Rights-clear spare: Yash's own painting |

To swap one in, change the `url()` in `style.css`.

## Yash's style choices
- Do not tie projects to institutions. Institutions belong under Positions and Education in the CV.
- No captions under research figures. No dashes in the essay. The essay is his own writing: do not reword it.
- Higher-derivative project: stress the nonperturbative approach, say "we", say "Monte Carlo simulations" (not HMC), and describe Lee-Wick theories as the longer-term goal. Make no "first" claim: earlier lattice work exists (Jansen, Kuti and Liu 1993, hep-lat/9305003).
- The menu says "Curriculum vitae", not "CV"; no CV link among the home page buttons.
- Short personal statements use `class="aside"` (serif italic): page introductions.
- Say "article", not "essay".
- No jump links under the Research heading. The footer says only "Get in touch", in italics, above the links, and the home page has no "Recent news" or "I also paint / And write" section (Yash's choice).
- No advisor on the home page. Logos sit beside link names, not instead of them.

## Hosting
GitHub Pages, from `main`, folder `/`, domain in `CNAME`. Pushing to `main` publishes the site within a few minutes.
`_config.yml` lists files kept in the repository but left out of the public site, including this one.

## Known gaps
- Comments and claps go to the same Google script as sign-ups (`tools/newsletter/`). Public comments are checked for abuse by OpenAI's free moderation service if the script has an `OPENAI_API_KEY`, and otherwise wait for Yash; private ones are only emailed. The script on Google must be updated by hand when `Code.gs` or `Send.html` changes.
- Subscribe: sign-ups are encrypted in the browser and saved by a Google script in the private repository `blog-subscribers`; Yash sends mail from a private page. Code and instructions: `tools/newsletter/`. Never commit the GitHub token or the passphrase.
- `art15` has no title, so it is not shown in the gallery (Yash's choice). The file is kept.
- The blog shows one essay for now, by Yash's choice.
- Phase-transition figure: checked against Onsager (Ising order), the critical Binder ratio, and single-site Metropolis energies (clock, phi^4). Remake `thumb-machine-learning.webp` after changing it.
- Higher-derivative figure: the free two-dimensional propagator, particle minus ghost, against the ordinary theory. The slider is the strength of the higher derivatives (it lowers M from 5.5 m to m). Labels use the same words as the project text. `green()` was checked against direct Fourier integration. After changing the figure, remake `thumb-higher-derivative*.webp`.

## Log
- **2026-12-24:** Redesign. Added the Fermilab moments project, two 2026 arXiv entries, the Edinburgh talk, SPARC fellowship, workshops, outreach and per-project skills. Restored artwork titles from the 2025 site. Images served went from about 45 MB to 1.6 MB. Yash's uncommitted edits from before this work are in `git stash` on the original machine.
- **2026-12-24, second round (Yash's feedback):** simpler home background, flow figure moved to Research at higher quality, serif headings (Cormorant Garamond), faint photo backgrounds, five colour options, interactive project figures, no PDF button on the CV, यश on the art page only. 
- **2026-12-24, third round:** day and evening themes, cleared image rights, Lee-Wick figure and text rewritten, transparent figures, captions removed, institutions separated from projects, one blog post.
- **2026-12-24, fourth round:** earlier photo backgrounds restored, analytics restored, project wording settled, logos added, new home and art introductions, new higher-derivative figure.
- **2026-12-24, tower background:** `bg-tower.webp` was enlarged four times from `cv-bg.jpg` (800x200) with Real-ESRGAN, run locally. The fine detail is the model's estimate.
- **2026-12-24:** published. GitHub Pages switched back on.
- **Next, separately:** update Yash's LinkedIn profile to match `cv.html`.
