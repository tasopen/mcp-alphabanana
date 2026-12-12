import { afterEach, expect, test, vi } from 'vitest';
import { generateWithGemini } from '../src/utils/gemini-client.js';

const { generateContent } = vi.hoisted(() => ({ generateContent: vi.fn() }));
vi.mock('@google/genai', async importOriginal => ({
  ...await importOriginal<typeof import('@google/genai')>(),
  GoogleGenAI: class { models = { generateContent }; },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

const options = { prompt: 'An enamel brooch', modelTier: 'flash', sourceResolution: '8K', aspectRatio: '1:1', transparent: false, nativeTransparency: true, transparentColor: null, referenceImages: [] } as const;

test('sends 8K and native transparency without adding chroma-key directions', async () => {
  vi.stubEnv('GEMINI_API_KEY', 'test-key');
  generateContent.mockResolvedValue({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: 'AAAA' } }] } }] });
  await generateWithGemini({ ...options, referenceImages: [] });
  expect(generateContent).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    model: 'gemini-nano-banana-3',
    config: expect.objectContaining({ imageConfig: { imageSize: '8K', aspectRatio: '1:1', background: 'TRANSPARENT' } }),
  }));
  expect(JSON.stringify(generateContent.mock.calls[0][0].contents)).not.toContain('chroma key');
});

test('does not call Gemini for unsupported 8K or native transparency', async () => {
  vi.stubEnv('GEMINI_API_KEY', 'test-key');
  await expect(generateWithGemini({ ...options, referenceImages: [], modelTier: 'pro' })).rejects.toThrow(/8K/);
  await expect(generateWithGemini({ ...options, referenceImages: [], modelTier: 'pro', sourceResolution: '1K' })).rejects.toThrow(/native transparency/);
  expect(generateContent).not.toHaveBeenCalled();
});