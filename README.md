# Yash Patil — Photography & Film Portfolio

The portfolio site of Yash Patil, a photographer and filmmaker from Mumbai.
The site is a single React page with five views, light and dark themes, and motion built around the photographs:

- **Main**: prints hang on a 3D clothesline. Scroll, drag or use the arrow keys to move along it; click a print to bring it forward.
- **Gallery**: every photo is laid out on a light table. Drag to pan, hover to lift a print, filter by category, and click to view it large.
- **Work**: reels and videos. Hover a card to play it.
- **About**: bio, skills and experience.
- **Contact**: inquiry form and Instagram.

Built with **Vite 6**, **React 19**, **TypeScript**, **Tailwind CSS 4** and **Motion**. Everything it uses is free.

---

## Quick start

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:4000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server on port 4000 |
| `npm run media` | Turn the original photos in `media/` into web-sized images and rebuild the photo list |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Type-check with `tsc` |
| `npx tsx scripts/check-layout.ts` | Self-check for the gallery table layout |

---

## Adding photos and videos

Media is kept light on purpose. Original photos never ship to visitors; a script makes small versions of each one and the site loads only what is on screen.

### Photos

1. Drop the originals into a category folder under `media/photos/`. **The folder name becomes the category.**

   ```
   media/
     photos/
       Portraits/
       Events/
       Sports/
       Candids/
       Uncategorized/   ← shown with no label until you sort them
   ```

   Make a new folder to add a new category; no code change is needed.

2. Run:

   ```bash
   npm run media
   ```

   For each photo this writes three WebP files to `public/media/photos/<category>/`:

   | Size | Width | Used for |
   | --- | --- | --- |
   | `thumb` | 600 px | Gallery table |
   | `md` | 1200 px | Home clothesline |
   | `full` | 2000 px | Viewer, loaded only when a photo is opened |

   It also corrects phone-photo rotation, strips EXIF and GPS data, and rewrites `src/media-manifest.json`, the list the site reads.
   Unchanged photos are skipped, and web copies of deleted photos are removed.

3. Commit `public/media/` and `src/media-manifest.json`.

The `media/` folder is **git-ignored**, so the original full-resolution photos live only on your machine. **Back them up somewhere else**, such as Google Drive or an external disk.

The home clothesline shows the first 11 landscape photos (`HERO_COUNT` in `src/App.tsx`).

### Video covers

Put cover images in `media/covers/` (for example `Vid1.png`) and run `npm run media`. They are referenced by file name in `src/components/WorkView.tsx`.

### Videos

Videos are listed in `portfolioVideos` in `src/components/WorkView.tsx`.

- **Short clips** can live in `public/Videos/`. Keep them small; around 720p and 1–2 MB is plenty for a hover preview. To shrink one with [ffmpeg](https://ffmpeg.org/) (free):

  ```bash
  ffmpeg -i in.mp4 -vf scale=-2:720 -c:v libx264 -crf 28 -preset slow -an -movflags +faststart out.mp4
  ```

- **Long films** are best uploaded to YouTube (unlisted works) and linked. YouTube hosts and streams them for free, at the right quality for each viewer.

---

## Project structure

```
media/                     original photos and covers (git-ignored, back these up)
public/
  media/                   generated web images (commit these)
  Videos/                  short video clips
  images/                  portrait
  logo/                    software logos
scripts/
  build-media.mjs          npm run media: originals → WebP + manifest
  check-layout.ts          self-check for the gallery layout
src/
  App.tsx                  views, hash routing, nav, theme toggle
  index.css                theme colours, fonts, shared pill style
  data.ts                  reads media-manifest.json
  media-manifest.json      generated photo list, don't edit by hand
  tableLayout.ts           where each print sits on the gallery table
  components/
    Clothesline.tsx        home 3D clothesline
    GalleryView.tsx        gallery table, filters, viewer
    WorkView.tsx           video cards
    AboutView.tsx          bio, skills, experience
    HeadlineReveal.tsx     big animated titles
    SkillsSection.tsx
    ExperienceSection.tsx
    InquiryCard.tsx
```

Views use the URL hash (`#/gallery`, `#/about`, and so on), so links can be shared and the back button works.

---

## Theming

Colours are CSS variables defined in `src/index.css`: `:root` holds the light theme and `.dark` the dark theme. Tailwind exposes them as utilities:

| Token | Use |
| --- | --- |
| `bg` | Page background |
| `ink`, `ink-2`, `ink-3` | Text: primary, secondary, muted |
| `line` | Borders and dividers |
| `card`, `well` | Raised surfaces and inputs |
| `paper` | Edge colour of the hanging prints |

Use these (`bg-bg`, `text-ink`, `border-line`, and so on) rather than fixed colours, so new sections work in both themes.

The theme follows the visitor's system setting until they use the toggle; after that their choice is saved in `localStorage`. A small script in `index.html` applies it before the first paint, so there is no flash.

Fonts are [Anton](https://fonts.google.com/specimen/Anton) for titles, and [Geist](https://fonts.google.com/specimen/Geist) and [Geist Mono](https://fonts.google.com/specimen/Geist+Mono) for text, all from Google Fonts.

---

## Motion

- The clothesline and the gallery table run their own `requestAnimationFrame` loops and write transforms straight to the DOM; React does not re-render while they move.
- The clothesline uses CSS 3D transforms, not WebGL. Each print is a damped spring, so it swings when the line moves and drifts in a light breeze.
- Page and section animations use Motion.
- When a visitor has **reduce motion** turned on in their system settings, the intro, swing and deal animations are skipped and everything appears in place.

---

## Deploying (free)

`npm run build` produces a static site in `dist/` that any static host can serve. Free options include [Cloudflare Pages](https://pages.cloudflare.com/), [Netlify](https://www.netlify.com/) and [Vercel](https://vercel.com/):

- Build command: `npm run build`
- Output directory: `dist`

If the generated images grow past roughly 1 GB, move `public/media/` to [Cloudflare R2](https://developers.cloudflare.com/r2/) (10 GB free, no bandwidth fees) and point the URLs in `scripts/build-media.mjs` at it.

---

## Known limitations

- **The inquiry form does not send anything yet.** Submitting shows a confirmation on screen only. To receive messages, connect it to a form service such as [Formspree](https://formspree.io/) or [Web3Forms](https://web3forms.com/), both of which have free plans.
- One video is hosted on Google Drive. Drive is slow for embedding and can block playback after many views; YouTube is a better home for it.

---

## Credits

Photography, films and content © Yash Patil. All rights reserved.

The layout and motion were inspired by the [Farline](https://farline.framer.website/) Framer template; the code in this repository is written independently.
