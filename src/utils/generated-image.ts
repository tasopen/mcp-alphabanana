import sharp from 'sharp';
import { MAX_GENERATED_PIXELS } from './generation-plan.js';

export async function inspectGeneratedImage(
  buffer: Buffer,
  options: { nativeTransparency: boolean; minimumSize?: { width: number; height: number } },
) {
  const image = sharp(buffer, { limitInputPixels: MAX_GENERATED_PIXELS, failOn: 'warning' });
  const { width, height, format, hasAlpha } = await image.metadata();
  if (!width || !height || width * height > MAX_GENERATED_PIXELS) {
    throw new Error('Gemini image has invalid dimensions or exceeds the generated pixel limit.');
  }
  const minimum = options.minimumSize;
  if (minimum && (width < minimum.width || height < minimum.height)) {
    throw new Error(`Gemini returned ${width}x${height}; expected at least ${minimum.width}x${minimum.height} for 8K.`);
  }
  if (options.nativeTransparency) {
    if (format !== 'png' || !hasAlpha) throw new Error('Gemini did not return a PNG with an alpha channel.');
    // Sharp's opacity check decodes and scans the image without creating a JS raw RGBA buffer.
    if ((await image.stats()).isOpaque) throw new Error('Gemini returned a fully opaque PNG; native transparency was requested.');
  }
  return { width, height };
}