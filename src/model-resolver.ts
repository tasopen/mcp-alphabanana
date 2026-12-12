import {
  MODEL_CONFIG,
  formatModelList,
  resolveModelKey,
  type ModelDefinition,
  type PublicModelName,
} from './config/model-config.js';

export interface ResolvedModel {
  ok: true;
  key: PublicModelName;
  config: ModelDefinition;
  googleModelId: string;
}

export type ModelResolution = ResolvedModel | { ok: false; error: string };

export function resolveModel(input: string): ModelResolution {
  const key = resolveModelKey(input);
  if (!key) {
    return { ok: false, error: `Unknown model: "${input}". Supported models: ${formatModelList()}.` };
  }

  const config = MODEL_CONFIG[key];
  return { ok: true, key, config, googleModelId: config.modelId };
}

export function resolveModelOrThrow(input: string): ResolvedModel {
  const resolution = resolveModel(input);
  if (!resolution.ok) throw new Error(resolution.error);
  return resolution;
}
