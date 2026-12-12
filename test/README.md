# Tests

## Goals

- Run MCP integration tests by spawning the FastMCP CLI and calling the MCP tool over stdio.
- Support low-cost sanity checks and a fuller test suite.

## Levels

### Unit (no API calls)

- `model-config.test.ts`: model mapping, removed names, aliases, capability limits, and 8K selection.
- `gemini-client.test.ts` and `native-image.test.ts`: mocked Gemini requests, PNG alpha validation, and alpha-preserving resize.
- `transparency.test.ts`: existing transparency post-processing behavior (`transparent=false` skips color keying, `transparent=true` produces alpha, JPG ignores transparency).

Run:

```bash
npm run test:unit
```

### Sanity

- Runs schema checks plus minimal image generation calls with small dimensions.
- Intended for quick confirmation with minimal API usage.
- `npm test` runs the unit tests together with the sanity suite.

Run:

```bash
npm test
# or
npm run test:sanity
```

### Full

- Exercises base64-only, file output, combine output, JPG transparency warning, relative outputPath error, reference images, and `0.5K` validation rejection.
- `npm run test:8k` is a separate, paid acceptance suite. Set `GEMINI_API_KEY`; it tests normal 8K, native landscape 8K, and native portrait 8K with alpha. Ordinary CI does not run it.

On 2026-12-12 (Windows, Node.js 24), all three 8K cases passed with `gemini-nano-banana-3`. Google reported approximately 29 s, 32 s, and 42 s server-side respectively; decoded input payloads were approximately 25, 26, and 70 MiB. The native portrait PNG contained non-opaque pixels at 6120 × 10880.
- Optional fallback-write test if `MCP_TEST_UNWRITABLE_PATH` is provided.

Run:

```bash
npm run test:full
```

If you want to save the console output, write it into `test/output` explicitly. Otherwise a shell redirect such as `> test_full_output.txt` or `Tee-Object test_full_output.txt` will create the log file in the current working directory.

PowerShell example:

```powershell
npm run test:full 2>&1 | Tee-Object test/output/test_full_output.txt
```

### Post-process only (no extra API calls)

- Runs the post-process pipeline against a cached raw image.
- The first run downloads an image from Gemini and caches it; subsequent runs reuse it.

Run:

```bash
npx tsx test/test-transparency-only.ts
```

## Environment Variables

- `GEMINI_API_KEY` (required for real API calls)
- `MCP_TEST_UNWRITABLE_PATH` (optional): absolute path that is expected to be unwritable

## Output

- Files are written under `test/output`.
- Fallback writes are forced into `test/output/fallback` via `MCP_FALLBACK_OUTPUT`.
- Saved console logs should also go under `test/output` when you intentionally capture test output.
