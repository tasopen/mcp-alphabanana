---
title: "mcp-alphabanana Specification"
version: "1.7.0"
license: "MIT"
node_compatibility: "^22.14.0 || ^24.0.0 || >=26.0.0"
---

# mcp-alphabanana Specification (v1.7.0, Nano Banana 3)

## 1. Overview

mcp-alphabanana is a Model Context Protocol server for generating image assets using Google Gemini AI. Nano Banana 3 (`gemini-nano-banana-3`) is the default model and supports direct 8K and native transparent PNG through `generateContent`. Advanced image editing is out of scope.

The server uses [FastMCP](https://www.npmjs.com/package/fastmcp) over standard input/output.

---

## Version History

| Version | Date | Highlights |
|---|---|---|
| 1.7.0 | 2026-12-12 | Nano Banana 3 becomes the default; direct 8K, native PNG alpha, and dependency updates; `Flash3.1` and `Flash2.5` removed. |
| 1.6.0 | 2026-10-08 | Nano Banana 2.1 (`gemini-nano-banana-2.1`) becomes the default model; `flash` alias updated; `0.5K` removed (1K/2K/4K only); Flash3.1 deprecated with shutdown on 2026-10-29; central model configuration (`src/config/model-config.ts`) introduced. |
| 1.4.3 | 2026-03-24 | Bump version to prepare a rebuilt MCPB bundle (repackage with updated artifacts). |
| 1.4.2 | 2026-03-22 | Reduce npm package size by excluding image assets; improve cross-platform `.mcpb` bundling; add logo icon to README. |

## 2. Model Specifications & Compatibility

To ensure a smooth transition for existing MCP clients (GitHub Copilot, Claude Desktop, etc.), a mapping layer is implemented.

| Input Model ID | Internal Model ID | Description |
| --- | --- | --- |
| `NanoBanana3` | `gemini-nano-banana-3` | **Default.** 1K/2K/4K/8K, native PNG alpha, Thinking/Grounding. |
| `NanoBanana2.1` | `gemini-nano-banana-2.1` | Previous default. 1K/2K/4K, Thinking/Grounding. |
| `Lite3.1` | `gemini-3.1-flash-lite-image` | Ultra-fast, cost-effective 1K-only model. No Search Grounding. |
| `Pro3` | `gemini-3-pro-image` | High-fidelity Pro model. |
| `flash` | `gemini-nano-banana-3` | Alias for `NanoBanana3`. |
| `pro` | `gemini-3-pro-image` | Alias for `Pro3`. |

Model metadata is defined in `src/config/model-config.ts` and consumed by the MCP schema, the model resolver, and generation planning. Migrate `Flash3.1` to `NanoBanana3` and `Flash2.5` to `Lite3.1`.

---

## 3. Image Generation Parameters (API Alignment)

Parameters are aligned with the [Official Gemini Image Generation Documentation](https://ai.google.dev/gemini-api/docs/image-generation) where possible.

### 3.1 Resolution & Aspect Ratio

The server uses a **Table-Driven Selection** logic to match the requested dimensions to valid Gemini API tiers.

* **Source Resolution (`output_resolution`):**
* `1K`: Max side ~1024px (Default).
* `2K`, `4K`: High-resolution tiers.
* `8K`: NanoBanana3 only, `v1beta`, `outputType: "file"`, absolute `outputPath`. The API timeout is 300 seconds. Normal mode accepts up to 8192 per side and selects 8K above 4096; `noresize` reports actual pixel dimensions (which can exceed 8192 on one side). Responses above 128 MiB or 67,108,864 pixels are rejected; an undersized 8K response is not upscaled to pass validation.
* `0.5K` is rejected.

* **Aspect ratios:**
* Standard: `1:1`, `4:3`, `3:4`, `16:9`, `9:16`, `21:9`.
* Extended (`NanoBanana3`, `NanoBanana2.1`): `1:4`, `4:1`, `1:8`, `8:1`.

**Auto-Selection Example:**
If a user requests `1000x240`:

1. Calculate Ratio: $1000 / 240 \approx 4.16$.
2. Match Table: Closest is `4:1`.
3. Set Tier: If not specified, the smallest supported resolution covering the requested size is selected (minimum `1K`).

```typescript
// aspect-ratio.ts
export const SUPPORTED_ASPECT_RATIOS = {
  '1:1': 1.0,
  '2:3': 0.667, '3:2': 1.5,
  '3:4': 0.75,  '4:3': 1.333,
  '4:5': 0.8,   '5:4': 1.25,
  '9:16': 0.5625, '16:9': 1.778,
  '21:9': 2.333,
  // --- Extreme aspect ratio added from Flash 3.1 (Nano Banana 2) ---
  '1:4': 0.25,  '4:1': 4.0,
  '1:8': 0.125, '8:1': 8.0,
} as const;

**Aspect Ratio Mapping Table**

| Ratio | Numeric | Closest Gemini Tier (default) | Notes |
|---:|---:|---|---|
| 1:1 | 1.00 | 1K (1024 px) | Icons and square assets |
| 16:9 | 1.778 | 1K | Standard wide format |
| 4:1 | 4.00 | 1K | Ultra-wide/panoramic; Flash 3.1 supported |
| 1:4 | 0.25 | 1K | Tall banner; Flash 3.1 supported |
```

### 3.2 Advanced Features

* **Thinking Mode (`thinking_mode`):**
* `medium` (default): Matches NanoBanana3's model default.
* `minimal`: Lowest latency responses (thinking still occurs).
* `high`: Deeper reasoning for complex prompts.
* `NanoBanana3` and `NanoBanana2.1` accept all three levels; `Pro3` accepts `minimal`/`high`, with fallback to `minimal`. `Lite3.1` ignores the setting.

* **Thought Summaries (`include_thoughts`):**
* `false` (default): Returns only the image.
* `true`: Returns the model's internal "thoughts" as text metadata (if supported by client).

* **Grounding Type (`grounding_type`):**
* `none` (default).
* `text`: Enables `Google Search_retrieval`.
* `image`: Enables `google_image_search_retrieval`.
* `both`: Enables both search tools.

---

### 3.3 Additional Parameters (implementation parity)

The server exposes additional parameters that are present in the implementation and should be considered part of the stable tool schema.

| Parameter | Type | Default | Description |
|---|---:|---|---|
| `debug` | boolean | `false` | When `true`, intermediate artifacts (raw Gemini images, masks, debug JSON) are written to the `outputPath` (must be absolute) and/or a configured fallback directory. |
| `colorTolerance` | integer (0-255) | `30` | Color-key tolerance for transparency extraction; lower values are stricter. |
| `fringeMode` | enum (`auto` | `crisp` | `hd`) | `auto` | Controls fringe reduction at alpha edges during mask post-processing. |
| `resizeMode` | enum (`crop` | `stretch` | `letterbox` | `contain`) | `crop` | How the generated image is fitted to `outputWidth`/`outputHeight`. |
| `outputCompression` | integer (0-100) | `85` | Quality for `webp`/`jpg` outputs (higher = better quality). |
| `include_metadata` | boolean | `false` | When `true` include grounding and reasoning metadata in the JSON output. |
| `outputType` | enum (`file` | `base64` | `combine`) | `combine` | Output delivery mode; when `file` or `combine` an absolute `outputPath` is required. |

## 4. Enhanced Transparency Pipeline

The "Alpha Banana" core (background removal) is expanded to support WebP.

* **Transparency Formats:**
* **PNG**: Fully supported (Color-keying + Despill).
* **WebP**: **New.** Supports alpha channel with better compression.
* **JPEG**: Supported but **no transparency** (falls back to solid background).

* **Implementation:**
The `sharp` pipeline will handle the format conversion *after* the alpha mask is applied.

---

### Transparency Pipeline Details

The post-processing pipeline applied after receiving the raw Gemini image is as follows:

1. Alpha Mask Extraction — if Gemini returns an alpha channel or mask, the pipeline extracts it as the primary mask. If not, color-key extraction is attempted using `transparentColor`.
2. Despill and Color‑Key — apply `transparentColor` with `colorTolerance` to remove uniform backgrounds and reduce color spill onto foreground subjects.
3. Fringe Reduction — apply `fringeMode` to smooth or harden edges as requested (`auto`, `crisp`, `hd`).
4. Format Encoding — convert to the requested `output_format` (`png`, `webp`, `jpg`) applying `outputCompression` when relevant.
5. Debug Artifacts — when `debug=true`, save intermediate files (e.g. `<outputFileName>_debug_raw.png`, `<outputFileName>_debug_mask.png`) to `outputPath`. If writing to `outputPath` fails, a fallback directory configured via `MCP_FALLBACK_OUTPUT` is used.

## 5. Multi-Image Reference Strategy

The server accepts up to **14 reference images** for each supported model.

* **Indexing Logic:** Images are passed to the API with internal tags like `input_file_0` through `input_file_13`.
* **Instruction Example:**
> "Generate a character that looks like **Image 0** but wears the uniform from **Image 1**."

---

### Reference Image Validation Rules

- Count: 0–14.
- MIME Types: `image/png`, `image/jpeg`, `image/webp`.
- Size Limit: 5 MiB per file (server-side enforced).
- Path Requirements: `referenceImages` passed as local file paths must be readable by the process; in CLI contexts they should be absolute or resolved relative to the working directory.
- Indexing: Files are bound to `input_file_0` … `input_file_N` in the order provided; prompts can reference these tags.

## 6. MCP Tool Schema (Summary)

```typescript
{
  name: "generate_image",
  parameters: {
    prompt: z.string(),
    model: z.enum(["NanoBanana3", "NanoBanana2.1", "Lite3.1", "Pro3", "flash", "pro"]).default("NanoBanana3"),
    output_resolution: z.string().optional(), // validated against ["1K", "2K", "4K", "8K"]
    output_format: z.enum(["png", "jpg", "webp"]).default("png"),
    transparent: z.boolean().default(false),
    grounding_type: z.enum(["none", "text", "image", "both"]).default("none"),
    thinking_mode: z.enum(["minimal", "medium", "high"]).default("medium"),
    include_thoughts: z.boolean().default(false),
    referenceImages: z.array(z.object({
      description: z.string().optional(),
      filePath: z.string()
    })).max(14).optional(),
    debug: z.boolean().default(false),
    colorTolerance: z.number().int().min(0).max(255).default(30),
    fringeMode: z.enum(["auto","crisp","hd"]).default("auto"),
    resizeMode: z.enum(["crop","stretch","letterbox","contain"]).default("crop"),
    include_metadata: z.boolean().default(false),
    outputType: z.enum(["file","base64","combine"]).default("combine"),
  }
}
```

---

## 7. Constraints & Model Feature Matrix

Model capabilities are declared once in `src/config/model-config.ts` and enforced by the model resolver and client.

- `NanoBanana3`: 1K/2K/4K/8K, thinking, grounding, extended aspect ratios, and native PNG alpha.
- `NanoBanana2.1`: 1K/2K/4K, thinking, grounding, extended aspect ratios.
- `Pro3`: 1K/2K/4K, thinking, grounding. `Lite3.1`: 1K only.
- `transparent: true` with NanoBanana3 PNG and no `transparentColor` sends `imageConfig.background: TRANSPARENT`. A PNG with actual non-opaque alpha is required. No-resize returns the original bytes; resized PNG preserves alpha. An explicit key color, WebP, or a different model uses the chroma-key path; JPEG ignores transparency and warns.

---

<!-- CLI examples intentionally omitted from spec; see README.md for user-facing command examples -->

## 8. References

- [FastMCP (npm)](https://www.npmjs.com/package/fastmcp)
- [FastMCP GitHub](https://github.com/punkpeye/fastmcp)
- [Model Context Protocol](https://modelcontextprotocol.io/)
- [Gemini Image Generation](https://ai.google.dev/gemini-api/docs/image-generation)
- [qhdrl12/mcp-server-gemini-image-generator](https://github.com/qhdrl12/mcp-server-gemini-image-generator) (Reference implementation)

---

## 9. Error Handling & Retry Policy

Observed implementation behavior:

- The server does not perform automatic retries of Gemini API calls. Calls to the Gemini client are made directly; on failure the tool returns an error to the caller. (See the `generate_image` tool error handler in `src/index.ts`, which inspects the error message for rate-limit indicators and returns a user-facing message.)
- On rate-limit-like errors the server maps the response to a friendly message: `Rate limit exceeded. Please retry after 60 seconds.` This is a user message only; no automatic retry or back-off is performed by the server.
- File write failures for output files are handled with a fallback write attempt: the server attempts to save outputs to `MCP_FALLBACK_OUTPUT` or a local `fallback-output` directory if the requested `outputPath` is not writable. This fallback behavior is implemented in the code.

Notes for implementers:

- A retry/back-off wrapper around `generateWithGemini` is not present but could be added (for example using `p-retry` which appears in the lockfile). If automatic retries are desired, wrap the API call with exponential back-off and respect any `retryAfter` headers returned by the upstream API.
- The current code does basic error classification by examining error text for `429` or `rate limit` and returns a static retry suggestion; for production robustness, prefer parsing structured API error responses when available.

## 10. Testing & CI Integration

- Unit tests cover model and resolution selection, Gemini request construction, native PNG validation and resizing, and existing chroma-key behaviour.
- Sanity tests: See `test/sanity.test.ts` for MCP connection, tool schema, and basic generation checks.
- Full pipeline tests: `test/full.test.ts`; paid 8K acceptance: `npm run test:8k`.
- Run tests locally: `npm run test` (unit + sanity), `npm run test:unit`, `npm run test:full`; add `-- --coverage` for coverage.
- Development commands: `npm run dev` (MCP dev server), `npm run inspect` (MCP Inspector UI).

## 11. Contribution & Localization

- Branch naming: `feat/` for features, `fix/` for fixes.
- Linting & formatting: ESLint + Prettier; run `npm run lint`.
- Localization: Keep `README.ja.md` and `spec.md` in sync; when adding user-facing text, provide translations.





