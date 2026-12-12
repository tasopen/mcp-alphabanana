import { clampResolutionToModel, isResolutionSupported, type AspectRatioKey, type ResolutionKey } from '../config/model-config.js';
import type { ResolvedModel } from '../model-resolver.js';
import { getGeminiNativeSize, selectAspectRatio } from './aspect-ratio.js';

export const MAX_OUTPUT_SIDE = 8192;
export const MAX_GENERATED_PIXELS = MAX_OUTPUT_SIDE ** 2;
export const MAX_GENERATED_BYTES = 128 * 1024 ** 2;
export const LARGE_IMAGE_TIMEOUT_MS = 300_000;

interface GenerationInput {
  noresize: boolean;
  aspectRatio?: AspectRatioKey;
  output_resolution?: string;
  outputWidth?: number;
  outputHeight?: number;
  outputType: 'file' | 'base64' | 'combine';
  output_format: 'png' | 'jpg' | 'webp';
  transparent: boolean;
  transparentColor: string | null;
}

export function planGeneration(args: GenerationInput, { key, config: { capabilities } }: ResolvedModel) {
  const { outputWidth, outputHeight, output_resolution: explicit } = args;
  const ratio = args.noresize ? args.aspectRatio : outputWidth && outputHeight
    ? selectAspectRatio(outputWidth, outputHeight, capabilities.supportedAspectRatios) : undefined;
  if (!ratio || !capabilities.supportedAspectRatios.includes(ratio)) {
    throw new Error(`${key} does not support the requested aspect ratio (${ratio ?? 'missing'}).`);
  }

  const needs8K = !args.noresize && Math.max(outputWidth ?? 0, outputHeight ?? 0) > 4096;
  if (needs8K && explicit && explicit !== '8K') {
    throw new Error('Output dimensions above 4096 pixels require 8K generation.');
  }
  let requested: ResolutionKey;
  if (explicit && isResolutionSupported(explicit)) {
    requested = explicit;
  } else if (needs8K) {
    requested = '8K';
  } else {
    const candidates = capabilities.supportedResolutions.filter(value => value !== '8K');
    requested = candidates.find(value => {
      const native = getGeminiNativeSize(key, ratio, value);
      return (outputWidth ?? 0) <= native.width && (outputHeight ?? 0) <= native.height;
    }) ?? candidates[candidates.length - 1];
  }

  if (requested === '8K') {
    if (!capabilities.supportedResolutions.includes('8K')) throw new Error(`${key} does not support 8K generation.`);
    if (args.outputType !== 'file') throw new Error('8K requires outputType="file" and an absolute outputPath.');
  }
  const sourceResolution = clampResolutionToModel(requested, capabilities.supportedResolutions);
  const transparency = !args.transparent || args.output_format === 'jpg' ? 'none'
    : capabilities.nativeTransparency && args.output_format === 'png' && args.transparentColor === null ? 'native'
    : 'chroma';
  return { aspectRatio: ratio, sourceResolution, transparency } as const;
}