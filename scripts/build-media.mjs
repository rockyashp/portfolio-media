// Turns originals in media/ into small web files in public/media/ plus src/media-manifest.json.
//   media/photos/<Category>/*.jpg  -> thumb (grid), md (home hero), full (viewer) WebP; folder name = category
//   media/covers/*                 -> video cover WebP
// Run: npm run media. Unchanged files are skipped; outputs whose source is gone are deleted.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'media');
const OUT = path.join(ROOT, 'public', 'media');
const MANIFEST = path.join(ROOT, 'src', 'media-manifest.json');
const IMG = /\.(jpe?g|png|webp|tiff?|heic|avif)$/i;

const slug = (s) => s.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ls = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : []);
const expected = new Set();

async function render(src, out, width, quality) {
  expected.add(out);
  if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs) return;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  // rotate() applies EXIF orientation; sharp drops EXIF (incl. GPS) by default.
  await sharp(src).rotate().resize({ width, withoutEnlargement: true }).webp({ quality }).toFile(out);
  console.log('built', path.relative(ROOT, out));
}

const photos = [];
for (const cat of ls(path.join(SRC, 'photos')).filter((d) => d.isDirectory())) {
  const files = ls(path.join(SRC, 'photos', cat.name)).filter((f) => f.isFile() && IMG.test(f.name));
  for (const f of files.sort((a, b) => a.name.localeCompare(b.name))) {
    const src = path.join(SRC, 'photos', cat.name, f.name);
    const base = `photos/${slug(cat.name)}`;
    const name = `${slug(f.name)}.webp`;
    const full = path.join(OUT, base, 'full', name);
    await render(src, path.join(OUT, base, 'thumb', name), 600, 72);
    await render(src, path.join(OUT, base, 'md', name), 1200, 78);
    await render(src, full, 2000, 82);
    const { width, height } = await sharp(full).metadata();
    photos.push({
      id: `${slug(cat.name)}/${slug(f.name)}`,
      category: cat.name === 'Uncategorized' ? undefined : cat.name, // unsorted photos get no public label
      thumbUrl: `/media/${base}/thumb/${name}`,
      mdUrl: `/media/${base}/md/${name}`,
      imageUrl: `/media/${base}/full/${name}`,
      width,
      height,
    });
  }
}

const covers = {};
for (const f of ls(path.join(SRC, 'covers')).filter((f) => f.isFile() && IMG.test(f.name))) {
  const name = `${slug(f.name)}.webp`;
  await render(path.join(SRC, 'covers', f.name), path.join(OUT, 'covers', name), 800, 75);
  covers[f.name.replace(/\.[^.]+$/, '')] = `/media/covers/${name}`;
}

// Prune outputs whose original was deleted or renamed.
const prune = (dir) => {
  for (const e of ls(dir)) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) prune(p);
    else if (!expected.has(p)) { fs.rmSync(p); console.log('removed', path.relative(ROOT, p)); }
  }
};
prune(OUT);

fs.writeFileSync(MANIFEST, JSON.stringify({ photos, covers }, null, 2) + '\n');
console.log(`manifest: ${photos.length} photos, ${Object.keys(covers).length} covers`);
