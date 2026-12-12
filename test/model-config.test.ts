import { describe, expect, test } from 'vitest';
import { DEFAULT_MODEL, DEFAULT_THINKING_LEVEL, MODEL_CONFIG, MODEL_ENUM_VALUES, clampThinkingLevelToModel, formatResolutionList, isResolutionSupported } from '../src/config/model-config.js';
import { resolveModel, resolveModelOrThrow } from '../src/model-resolver.js';
import { getGeminiNativeSize } from '../src/utils/aspect-ratio.js';
import { planGeneration } from '../src/utils/generation-plan.js';

const input = { noresize: false, outputWidth: 800, outputHeight: 600, outputType: 'file', output_format: 'png', transparent: false, transparentColor: null } as const;
const plan = (options: Partial<Parameters<typeof planGeneration>[0]>, name = DEFAULT_MODEL) => planGeneration({ ...input, ...options }, resolveModelOrThrow(name));

describe('model configuration', () => {
  test('has exactly one default and resolves both aliases', () => {
    expect(DEFAULT_MODEL).toBe('NanoBanana3');
    expect(Object.values(MODEL_CONFIG).filter(model => 'default' in model)).toHaveLength(1);
    expect(resolveModelOrThrow('flash')).toMatchObject({ key: DEFAULT_MODEL, googleModelId: 'gemini-nano-banana-3' });
    expect(resolveModelOrThrow('pro').googleModelId).toBe('gemini-3-pro-image');
    expect(resolveModelOrThrow('NanoBanana2.1').googleModelId).toBe('gemini-nano-banana-2.1');
    expect(resolveModelOrThrow('Lite3.1').googleModelId).toBe('gemini-3.1-flash-lite-image');
    expect(DEFAULT_THINKING_LEVEL).toBe('medium');
    expect(clampThinkingLevelToModel('medium', MODEL_CONFIG.Pro3.capabilities)).toBe('minimal');
  });

  test.each(['Flash3.1', 'Flash2.5', 'unknown'])('rejects %s', model => {
    expect(MODEL_ENUM_VALUES).not.toContain(model);
    expect(resolveModel(model)).toMatchObject({ ok: false, error: expect.stringContaining('Unknown model') });
  });

  test('supports uppercase 8K but not 0.5K', () => {
    expect(isResolutionSupported('8K')).toBe(true);
    expect(isResolutionSupported('8k')).toBe(false);
    expect(isResolutionSupported('0.5K')).toBe(false);
    expect(formatResolutionList()).toBe('1K, 2K, 4K, and 8K');
  });
});

describe('generation planning', () => {
  test('selects the smallest sufficient resolution through 4096 pixels', () => {
    expect(plan({}).sourceResolution).toBe('1K');
    expect(plan({ outputWidth: 4096, outputHeight: 4096 }).sourceResolution).toBe('4K');
    expect(plan({ output_resolution: '4K' }, 'Lite3.1').sourceResolution).toBe('1K');
  });

  test('selects 8K above 4096 or via explicit override', () => {
    expect(plan({ outputWidth: 4097 }).sourceResolution).toBe('8K');
    expect(plan({ output_resolution: '8K' }).sourceResolution).toBe('8K');
    expect(() => plan({ outputWidth: 4097, output_resolution: '4K' })).toThrow(/require 8K/);
    expect(() => plan({ outputWidth: 4097 }, 'Lite3.1')).toThrow(/does not support 8K/);
    expect(() => plan({ output_resolution: '8K' }, 'NanoBanana2.1')).toThrow(/does not support 8K/);
  });

  test.each(['base64', 'combine'] as const)('rejects inline 8K (%s)', outputType => {
    expect(() => plan({ outputType, output_resolution: '8K' })).toThrow(/outputType="file"/);
  });

  test('selects model-specific ratios and native dimensions', () => {
    expect(plan({ outputWidth: 50, outputHeight: 400 }, 'NanoBanana2.1').aspectRatio).toBe('1:8');
    expect(() => plan({ noresize: true, aspectRatio: '1:8' }, 'Pro3')).toThrow(/aspect ratio/);
    expect(getGeminiNativeSize('NanoBanana3', '16:9', '8K')).toEqual({ width: 10880, height: 6120 });
    expect(getGeminiNativeSize('NanoBanana3', '9:16', '8K')).toEqual({ width: 6120, height: 10880 });
    expect(getGeminiNativeSize('NanoBanana3', '4:5', '1K')).not.toEqual(getGeminiNativeSize('NanoBanana2.1', '4:5', '1K'));
  });

  test('keeps existing chroma-key routes and does not request JPEG transparency', () => {
    expect(plan({ transparent: true }).transparency).toBe('native');
    expect(plan({ transparent: true, transparentColor: '#00FF00' }).transparency).toBe('chroma');
    expect(plan({ transparent: true, output_format: 'webp' }).transparency).toBe('chroma');
    expect(plan({ transparent: true }, 'NanoBanana2.1').transparency).toBe('chroma');
    expect(plan({ transparent: true, output_format: 'jpg' }).transparency).toBe('none');
  });
});