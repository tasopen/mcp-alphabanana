/**
 * Aspect ratio calculation utilities for Gemini image generation.
 * Automatically selects the closest supported aspect ratio based on output dimensions.
 */

import {
  SUPPORTED_RESOLUTIONS,
  SUPPORTED_ASPECT_RATIO_KEYS,
  type AspectRatioKey,
  type PublicModelName,
  type ResolutionKey,
} from '../config/model-config.js';

export { SUPPORTED_ASPECT_RATIO_KEYS, type AspectRatioKey };

export const SUPPORTED_ASPECT_RATIOS: Record<AspectRatioKey, number> = {
  '1:1': 1.0,
  '2:3': 2 / 3,       // 0.667 - Portrait cards
  '3:2': 3 / 2,       // 1.5 - Landscape scenes
  '3:4': 3 / 4,       // 0.75 - Character portraits
  '4:3': 4 / 3,       // 1.333 - UI panels
  '4:5': 4 / 5,       // 0.8 - Mobile UI
  '5:4': 5 / 4,       // 1.25 - Tile sets
  '9:16': 9 / 16,     // 0.5625 - Mobile backgrounds
  '16:9': 16 / 9,     // 1.778 - Game backgrounds
  '21:9': 21 / 9,     // 2.333 - Ultra-wide backgrounds
  // Nano Banana 2 extreme ratios
  '1:4': 1 / 4,       // 0.25 - Extremely tall
  '4:1': 4 / 1,       // 4.0 - Extremely wide
  '1:8': 1 / 8,       // 0.125 - Ultra tall
  '8:1': 8 / 1,       // 8.0 - Ultra wide
};

/**
 * Supported generation resolutions.
 * Sourced from the central model configuration (single source of truth).
 * v1.6.0: `0.5K` has been removed.
 */
export const GEMINI_RESOLUTION_KEYS = SUPPORTED_RESOLUTIONS;
export type GeminiResolutionKey = ResolutionKey;

type NativeSizes<R extends ResolutionKey> = Record<AspectRatioKey, Record<R, readonly [number, number]>>;

const LEGACY_NATIVE_SIZES: NativeSizes<Exclude<ResolutionKey, '8K'>> = {
  '1:1':    { '1K': [1024, 1024],  '2K': [2048, 2048],  '4K': [4096, 4096] },
  '1:4':    { '1K': [512, 2048],   '2K': [1024, 4096],  '4K': [2048, 8192] },
  '1:8':    { '1K': [384, 3072],   '2K': [768, 6144],   '4K': [1536, 12288] },
  '2:3':    { '1K': [848, 1264],   '2K': [1696, 2528],  '4K': [3392, 5056] },
  '3:2':    { '1K': [1264, 848],   '2K': [2528, 1696],  '4K': [5056, 3392] },
  '3:4':    { '1K': [896, 1200],   '2K': [1792, 2400],  '4K': [3584, 4800] },
  '4:1':    { '1K': [2048, 512],   '2K': [4096, 1024],  '4K': [8192, 2048] },
  '4:3':    { '1K': [1200, 896],   '2K': [2400, 1792],  '4K': [4800, 3584] },
  '4:5':    { '1K': [928, 1152],   '2K': [1856, 2304],  '4K': [3712, 4608] },
  '5:4':    { '1K': [1152, 928],   '2K': [2304, 1856],  '4K': [4608, 3712] },
  '8:1':    { '1K': [3072, 384],   '2K': [6144, 768],   '4K': [12288, 1536] },
  '9:16':   { '1K': [768, 1376],   '2K': [1536, 2752],  '4K': [3072, 5504] },
  '16:9':   { '1K': [1376, 768],   '2K': [2752, 1536],  '4K': [5504, 3072] },
  '21:9':   { '1K': [1584, 672],   '2K': [3168, 1344],  '4K': [6336, 2688] },
};

// https://aistudio.google.com/docs/image-generation#aspect-ratios-and-image-size
const NANO_BANANA_3_NATIVE_SIZES: NativeSizes<ResolutionKey> = {
  '1:1': { '1K': [1024, 1024], '2K': [2048, 2048], '4K': [4096, 4096], '8K': [8192, 8192] },
  '1:4': { '1K': [512, 2048], '2K': [1024, 4096], '4K': [2048, 8192], '8K': [4096, 16384] },
  '1:8': { '1K': [352, 2816], '2K': [704, 5632], '4K': [1408, 11264], '8K': [2816, 22528] },
  '2:3': { '1K': [832, 1248], '2K': [1664, 2496], '4K': [3328, 4992], '8K': [6656, 9984] },
  '3:2': { '1K': [1248, 832], '2K': [2496, 1664], '4K': [4992, 3328], '8K': [9984, 6656] },
  '3:4': { '1K': [864, 1152], '2K': [1752, 2336], '4K': [3504, 4672], '8K': [7008, 9344] },
  '4:1': { '1K': [2048, 512], '2K': [4096, 1024], '4K': [8192, 2048], '8K': [16384, 4096] },
  '4:3': { '1K': [1152, 864], '2K': [2336, 1752], '4K': [4672, 3504], '8K': [9344, 7008] },
  '4:5': { '1K': [895, 1120], '2K': [1817, 2272], '4K': [3634, 4544], '8K': [7268, 9088] },
  '5:4': { '1K': [1120, 895], '2K': [2272, 1817], '4K': [4544, 3634], '8K': [9088, 7268] },
  '8:1': { '1K': [2816, 352], '2K': [5632, 704], '4K': [11264, 1408], '8K': [22528, 2816] },
  '9:16': { '1K': [756, 1344], '2K': [1530, 2720], '4K': [3060, 5440], '8K': [6120, 10880] },
  '16:9': { '1K': [1344, 756], '2K': [2720, 1530], '4K': [5440, 3060], '8K': [10880, 6120] },
  '21:9': { '1K': [1493, 640], '2K': [3061, 1312], '4K': [6122, 2624], '8K': [12244, 5248] },
};

/**
 * Select the closest supported aspect ratio based on output dimensions.
 * @param width - Output image width in pixels
 * @param height - Output image height in pixels
 * @returns The closest supported aspect ratio string (e.g., '16:9')
 */
export function selectAspectRatio(width: number, height: number, ratios: readonly AspectRatioKey[] = SUPPORTED_ASPECT_RATIO_KEYS): AspectRatioKey {
  const targetRatio = width / height;

  let closestRatio: AspectRatioKey = '1:1';
  let minDifference = Infinity;

  for (const ratioKey of ratios) {
    const ratioValue = SUPPORTED_ASPECT_RATIOS[ratioKey];
    const difference = Math.abs(targetRatio - ratioValue);
    if (difference < minDifference) {
      minDifference = difference;
      closestRatio = ratioKey;
    }
  }

  return closestRatio;
}

/**
 * Get the numeric value of an aspect ratio.
 * @param ratio - Aspect ratio key (e.g., '16:9')
 * @returns The numeric ratio value
 */
export function getAspectRatioValue(ratio: AspectRatioKey): number {
  return SUPPORTED_ASPECT_RATIOS[ratio];
}

/**
 * Get the native Gemini pixel size for a supported aspect ratio and generation resolution.
 */
export function getGeminiNativeSize(model: PublicModelName, aspectRatio: AspectRatioKey, resolution: ResolutionKey): { width: number; height: number } {
  const dimensions = model === 'NanoBanana3' ? NANO_BANANA_3_NATIVE_SIZES[aspectRatio][resolution]
    : resolution === '8K' ? undefined : LEGACY_NATIVE_SIZES[aspectRatio][resolution];
  if (!dimensions) throw new Error(`${model} does not support ${resolution} generation.`);
  const [width, height] = dimensions;
  return { width, height };
}
