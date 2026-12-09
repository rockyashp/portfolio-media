# Yash Patil — Photographer & Filmmaker

Mumbai-based photographer, filmmaker and social media creator.

I photograph portraits, events, sports and candid moments, and I make short films and reels. My work leans on strong shadows, bold geometry and unplanned human moments.

---

## Experience

| Period | Role | Organization |
| --- | --- | --- |
| December 2026 — Present | Social Media Intern | The Viral Fever (TVF), Mumbai |
| 2026 — Present | VCC Media Lead | Vidyalankar Institute of Technology, Mumbai |
| June 2026 — August 2026 | Media Agency Professional | Crewfluence, Mumbai |
| 2025 — 2026 | GDG Media Core | Vidyalankar Institute of Technology, Mumbai |
| 2025 — 2026 | ITSA Media Core | Vidyalankar Institute of Technology, Mumbai |
| July 2025 — August 2025 | Dell Student Content Ambassador | Dell Technologies, Mumbai |

- **The Viral Fever:** planning social media content for TVF and managing its social media channels.
- **VCC:** directing event coverage, live streams and promotional teasers for student community initiatives.
- **Crewfluence:** digital media production, brand strategy and collaborative content projects.
- **GDG:** camera coverage, videos and visual brand assets for Google Developer Groups events.
- **ITSA:** photography, design direction and digital newsletters for the Information Technology Student Association.
- **Dell:** represented Dell on campus through product storytelling and tech events.

---

## Skills

- **Adobe Lightroom:** RAW development and precise color grading
- **Adobe Premiere Pro:** video editing and storytelling
- **DaVinci Resolve:** cinematic color correction and grading
- **Canva:** social media graphics and visual design

---

## Work with me

Open to photography, film and social media projects.

- Instagram: [@me_n_yashp](https://www.instagram.com/me_n_yashp/)
- Or use the contact form on the site.

---

## About this site

A single-page portfolio built with React 19, Vite, Tailwind CSS 4 and Motion.

| Page | What it shows |
| --- | --- |
| `#/main` | Hero: prints hanging on a clothesline. Scroll, drag or use the arrow keys; click or press Enter to open a print. |
| `#/work` | Films and photo sets, grouped by category. |
| `#/gallery` | Every photo scattered on a table, with zoom and a full-screen viewer. |
| `#/about` | Bio, experience and skills. |
| `#/contact` | Enquiry form (sent through Formspree) and Instagram link. |

Light and dark themes follow the visitor's OS until they pick one with the toggle. Animations are reduced when the OS asks for reduced motion.

### Run it locally

Requires Node.js 20.11 or newer.

```bash
npm install
cp .env.example .env   # then fill in VITE_FORMSPREE_ID (see below)
npm run dev            # http://localhost:4000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on port 4000 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Type-check with TypeScript |
| `npm run media` | Rebuild web images from the originals in `media/` |
| `npx tsx scripts/check-layout.ts` | Self-check for the gallery layout |

### Contact form

The form posts to [Formspree](https://formspree.io). Set the form ID (the part after `/f/` in your form's endpoint) in `.env`:

```
VITE_FORMSPREE_ID=xyzabcde
```

Vite builds the ID into the site, so set the same variable on your host (Vercel, Netlify, etc.) and redeploy. Without it, the form tells visitors it isn't set up yet and points them to Instagram. The ID is not secret: it is visible in any Formspree form.

### Adding photos and video covers

Original full-size files live in `media/`. That folder is git-ignored, so keep your own backup.

```
media/
  photos/<Category>/*.jpg   # folder name becomes the photo's category ("Uncategorized" gets no label)
  covers/*.png              # video cover images
```

Run `npm run media` after adding, removing or renaming files. It:

- writes three WebP sizes per photo to `public/media/` (`thumb` 600px for grids, `md` 1200px for the hero, `full` 2000px for the viewer),
- fixes rotation from EXIF and strips EXIF data, including GPS location,
- skips files that haven't changed and deletes outputs whose original is gone,
- regenerates `src/media-manifest.json`, which the site reads. Don't edit that file by hand.

### Project layout

```
src/
  App.tsx              # routing (URL hash), theme, nav, hero and contact pages
  components/          # Clothesline, WorkView, GalleryView, AboutView, InquiryCard, ...
  data.ts              # photos and covers, loaded from media-manifest.json
  tableLayout.ts       # gallery table layout
  index.css            # theme colours (CSS variables) and shared styles
scripts/
  build-media.mjs      # npm run media
  check-layout.ts      # layout self-check
public/                # favicons, logos and generated media
```

---

Photography, films and content © Yash Patil. All rights reserved.
