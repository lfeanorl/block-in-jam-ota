import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const SRC_SVG = path.join(ROOT, 'public', 'icons', 'app-icon.svg');
const OUT_DIR = path.join(ROOT, 'public', 'icons');
const ANDROID_RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');

const MIPMAP_SIZES: ReadonlyArray<{ folder: string; size: number }> = [
  { folder: 'mipmap-mdpi', size: 48 },
  { folder: 'mipmap-hdpi', size: 72 },
  { folder: 'mipmap-xhdpi', size: 96 },
  { folder: 'mipmap-xxhdpi', size: 144 },
  { folder: 'mipmap-xxxhdpi', size: 192 },
];

async function run() {
  if (!fs.existsSync(SRC_SVG)) {
    throw new Error(`Missing source SVG: ${SRC_SVG}`);
  }
  const svgBuffer = fs.readFileSync(SRC_SVG);
  fs.mkdirSync(OUT_DIR, { recursive: true });

  await sharp(svgBuffer).resize(192, 192).png().toFile(path.join(OUT_DIR, 'icon-192.png'));
  await sharp(svgBuffer).resize(512, 512).png().toFile(path.join(OUT_DIR, 'icon-512.png'));
  await sharp(svgBuffer).resize(180, 180).png().toFile(path.join(OUT_DIR, 'apple-touch-icon.png'));
  console.log('[icons] Generated public/icons/{icon-192,icon-512,apple-touch-icon}.png');

  if (fs.existsSync(ANDROID_RES)) {
    for (const m of MIPMAP_SIZES) {
      const dir = path.join(ANDROID_RES, m.folder);
      fs.mkdirSync(dir, { recursive: true });
      await sharp(svgBuffer).resize(m.size, m.size).png().toFile(path.join(dir, 'ic_launcher.png'));
      await sharp(svgBuffer).resize(m.size, m.size).png().toFile(path.join(dir, 'ic_launcher_round.png'));
      await sharp(svgBuffer).resize(m.size, m.size).png().toFile(path.join(dir, 'ic_launcher_foreground.png'));
    }
    console.log('[icons] Generated Android mipmap-* launcher icons');
  }
}

run().catch((err) => {
  console.error('[icons] Failed:', err);
  process.exit(1);
});
