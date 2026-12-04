// Decodes a JPEG/PNG buffer to {width, height, data: RGBA} with sharp (already installed as part of Next.js).
import sharp from 'sharp';
export default async function decode(buf) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data };
}
