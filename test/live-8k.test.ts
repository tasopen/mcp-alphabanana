import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { callToolAndParse, closeMcpClient, createMcpClient, type McpClientHandle } from './helpers/mcp-client.js';

describe.runIf(process.env.MCP_TEST_8K === '1')('paid Gemini 8K acceptance', () => {
  let handle: McpClientHandle;
  let outputPath: string;
  beforeAll(async () => {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is required for test:8k.');
    outputPath = await fs.mkdtemp(path.join(os.tmpdir(), 'alphabanana-8k-'));
    handle = await createMcpClient();
  });
  afterAll(async () => {
    if (handle) await closeMcpClient(handle);
    if (outputPath) await fs.rm(outputPath, { recursive: true, force: true });
  });

  test.each([
    { name: 'normal', args: { outputWidth: 4200, outputHeight: 2362, output_format: 'jpg' }, width: 4200, height: 2362, format: 'jpeg' },
    { name: 'landscape', args: { noresize: true, aspectRatio: '16:9', output_format: 'jpg' }, width: 10880, height: 6120, format: 'jpeg' },
    { name: 'portrait-alpha', args: { noresize: true, aspectRatio: '9:16', output_format: 'png', transparent: true }, width: 6120, height: 10880, format: 'png' },
  ])('$name', async ({ name, args, width, height, format }) => {
    const start = performance.now();
    const { parsed } = await callToolAndParse(handle.client, {
      name: 'generate_image',
      arguments: {
        prompt: 'An isolated finely detailed enamel brooch shaped like a kingfisher in flight, centered, object fully in frame.',
        outputFileName: name, outputType: 'file', outputPath, output_resolution: '8K',
        thinking_mode: 'minimal', include_metadata: true, ...args,
      },
    }, { testName: name }, 320_000);
    expect(parsed.success, parsed.message).toBe(true);
    expect(parsed.base64).toBeUndefined();
    expect(parsed).toMatchObject({ width, height, metadata: { modelVersion: expect.stringContaining('gemini-nano-banana-3') } });
    const image = sharp(parsed.filePath);
    expect(await image.metadata()).toMatchObject({ width, height, format });
    if (args.transparent) expect((await image.stats()).isOpaque).toBe(false);
    console.info(JSON.stringify({ name, model: parsed.metadata.modelVersion, width, height, format,
      alpha: Boolean(args.transparent), bytes: (await fs.stat(parsed.filePath)).size, ms: Math.round(performance.now() - start) }));
  }, 340_000);
});