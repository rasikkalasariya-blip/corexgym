import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const source = 'stitch_corexgym_digital_experience_platform/corexgym_homepage_desktop/images';
const names = ['hero', 'marcus', 'sofia', 'comparison', 'weight-loss', 'muscle-building',
  'strength', 'functional', 'mobility', 'personal-training', 'gym-interior', 'progress',
  'barbell-floor', 'cardio-deck', 'turf', 'blog-strength', 'blog-nutrition', 'closing'];
await mkdir('public/images', { recursive: true });
for (const [index, name] of names.entries()) {
  const photo = sharp(join(source, 'image_' + (index + 1) + '.png'));
  await photo.resize({ width: 1376, withoutEnlargement: true })
    .webp({ quality: 85 }).toFile(join('public/images', name + '.webp'));
}
for (const width of [480, 768, 1024]) {
  await sharp(join(source, 'image_1.png')).resize({ width })
    .webp({ quality: 82, effort: 5 }).toFile(join('public/images', 'hero-' + width + '.webp'));
}
await sharp(join(source, 'image_1.png')).resize(1200, 630, { position: 'right' })
  .jpeg({ quality: 86 }).toFile('public/images/social.jpg');

