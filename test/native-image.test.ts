import sharp from 'sharp';
import { expect, test } from 'vitest';
import { inspectGeneratedImage } from '../src/utils/generated-image.js';
import { postProcess } from '../src/utils/post-processor.js';

test('validates native alpha and keeps partial alpha and transparent padding', async () => {
  const buffer = await sharp(Buffer.from([220, 20, 40, 0, 220, 20, 40, 128, 220, 20, 40, 255]),
    { raw: { width: 3, height: 1, channels: 4 } }).png().toBuffer();
  expect(await inspectGeneratedImage(buffer, { nativeTransparency: true })).toEqual({ width: 3, height: 1 });
  const resized = await postProcess(buffer, {
    width: 3, height: 3, format: 'png', resizeMode: 'letterbox', skipResize: false,
    transparentColor: null, hasTransparency: true, colorTolerance: 30, fringeMode: 'auto',
  });
  const raw = await sharp(resized).raw().toBuffer();
  expect([...raw.filter((_, index) => index % 4 === 3)]).toEqual([0, 0, 0, 0, 128, 255, 0, 0, 0]);
});

test('rejects missing or opaque alpha, corrupt PNG, and lower-than-requested dimensions', async () => {
  const image = sharp({ create: { width: 8, height: 8, channels: 3, background: 'red' } });
  const rgb = await image.clone().png().toBuffer();
  const rgba = await image.clone().ensureAlpha().png().toBuffer();
  await expect(inspectGeneratedImage(rgb, { nativeTransparency: true })).rejects.toThrow(/alpha channel/);
  await expect(inspectGeneratedImage(rgba, { nativeTransparency: true })).rejects.toThrow(/fully opaque/);
  await expect(inspectGeneratedImage(rgb.subarray(0, 25), { nativeTransparency: true })).rejects.toThrow();
  await expect(inspectGeneratedImage(rgb, { nativeTransparency: false, minimumSize: { width: 8192, height: 8192 } })).rejects.toThrow(/for 8K/);
});