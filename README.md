# mcp-alphabanana

<img src="https://raw.githubusercontent.com/tasopen/mcp-alphabanana/main/images/mcp-alphabanana.png" width="48" alt="mcp-alphabanana logo" /> [![npm version](https://img.shields.io/npm/v/@tasopen/mcp-alphabanana)](https://www.npmjs.com/package/@tasopen/mcp-alphabanana)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

English | [日本語](README.ja.md)

mcp-alphabanana is a Model Context Protocol (MCP) server for generating image assets with Google Gemini. It is built for MCP-compatible clients and agent workflows that need fast image generation, transparent outputs, reference-image guidance, and flexible delivery formats.

Keywords: MCP server, Model Context Protocol, Gemini AI, image generation, FastMCP

Key capabilities:
- Nano Banana 3 by default, with direct 8K generation and native transparent PNG
- Chroma-key transparency for WebP and other PNG workflows
- Multi-image style guidance with local reference image files
- Flexible file, base64, or combined outputs for agent workflows

![alphabanana demo](https://raw.githubusercontent.com/tasopen/mcp-alphabanana/main/images/alphabanana.gif)

## Quick Start

For the npm package, use Node.js 22.14 or later in the 22.x series, 24.x, or 26.0 and later.

Run the MCP server with npx:

```bash
npx -y @tasopen/mcp-alphabanana
```
Or add it to your MCP configuration:

```json
{
  "mcp": {
    "servers": {
      "mcp-alphabanana": {
        "command": "npx",
        "args": ["-y", "@tasopen/mcp-alphabanana"],
        "env": {
          "GEMINI_API_KEY": "${env:GEMINI_API_KEY}"
        }
      }
    }
  }
}
```

Set `GEMINI_API_KEY` before starting the server.

For Claude Desktop,
Download `mcp-alphabanana-latest.mcpb`, then add it as Extension from Claude Desktop Settings. For Windows, Recommend add 'FileSystem' extension for better local file handling.  
[![Download MCPB](https://img.shields.io/badge/Download-mcpb-blue?logo=github&style=flat-square)](https://github.com/tasopen/mcp-alphabanana/releases/latest/download/mcp-alphabanana-latest.mcpb) 


## Claude Registry

The Claude registry / MCPB package metadata is defined in `manifest.json` and ships with the static 512x512 icon at `images/mcp-alphabanana.png`.

Native `sharp` runtime packages are declared as optional dependencies so `.mcpb` installs can resolve the correct prebuilt binary on each supported platform without relying on postinstall hooks.

- Stable MCPB URL: `https://github.com/tasopen/mcp-alphabanana/releases/latest/download/mcp-alphabanana-latest.mcpb`
- Versioned MCPB URL pattern: `https://github.com/tasopen/mcp-alphabanana/releases/download/vVERSION/mcp-alphabanana-VERSION.mcpb`
- Support: [GitHub Issues](https://github.com/tasopen/mcp-alphabanana/issues)

## MCP Server

This repository provides an MCP server that enables AI agents to generate images using Google Gemini.

It can be used with MCP-compatible clients such as:

- Claude Desktop
- VS Code MCP
- Cursor

Built with [FastMCP 4](https://www.npmjs.com/package/fastmcp) for a simplified codebase and flexible output options.

Glama MCP Server badge:  
<a href="https://glama.ai/mcp/servers/tasopen/mcp-alphabanana">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/tasopen/mcp-alphabanana/badge" />
</a>

## Available Tools

### generate_image

Generates images using Google Gemini with optional transparency, local reference images, grounding, and reasoning metadata.

For Claude Desktop, prefer `outputType=file` for medium or large images. `base64` and `combine` responses consume Claude context and can hit the client's size limit. On Windows, use the FileSystem extension to choose a writable absolute `outputPath` and any local `referenceImages` paths.

Key parameters:

- `prompt` (string): description of the image to generate
- `model`: `NanoBanana3` (default), `NanoBanana2.1`, `Lite3.1`, `Pro3`, plus aliases `flash`, `pro`
- `outputWidth` and `outputHeight`: requested final image size in pixels in normal mode
- `noresize` + `aspectRatio` + `output_resolution`: return Gemini native size without resizing
- `output_resolution`: `1K`, `2K`, `4K`, or `8K`; only `NanoBanana3` supports `8K`
- `output_format`: `png`, `jpg`, `webp`
- `outputType`: `file`, `base64`, `combine`
- `outputPath`: required when `outputType` is `file` or `combine`
- `transparent`: native alpha for NanoBanana3 PNG; chroma key for other PNG/WebP workflows
- `referenceImages`: optional array of local reference image files
- `grounding_type` and `thinking_mode`: advanced Gemini controls (`thinking_mode`: `minimal` / `medium` / `high`, default `medium`)

### Model Selection

| Input Model ID | Internal Model ID | Description |
| --- | --- | --- |
| `NanoBanana3` | `gemini-nano-banana-3` | **Default.** 1K/2K/4K/8K; native transparent PNG. |
| `NanoBanana2.1` | `gemini-nano-banana-2.1` | Previous default; 1K/2K/4K. |
| `Lite3.1` | `gemini-3.1-flash-lite-image` | Ultra-fast, cost-effective 1K-only model. No Search Grounding. |
| `Pro3` | `gemini-3-pro-image` | High-fidelity model; 1K/2K/4K. |
| `flash` | `gemini-nano-banana-3` | Alias for `NanoBanana3`. |
| `pro` | `gemini-3-pro-image` | Alias for `Pro3`. |

**Upgrading to 1.7.0:** `flash` now selects `NanoBanana3`. Replace `Flash3.1` with `NanoBanana3` and `Flash2.5` with `Lite3.1`. Set `model: "NanoBanana2.1"` to keep using the previous default. See the [changelog](CHANGELOG.md) for the full list of changes.

### Direct 8K and native alpha

8K requires `NanoBanana3`, `outputType: "file"`, and an absolute `outputPath`. Configure your MCP client to wait at least 300 seconds. `base64` and `combine` are not supported at 8K.

In normal resize mode, the final dimensions must be 8–8192 pixels per side. If either side exceeds 4096 pixels, 8K is selected automatically when `output_resolution` is omitted; explicitly selecting a lower resolution is an error. Use `noresize: true` to keep the model's native dimensions, which can exceed 8192 pixels on one side. See the portrait example below.

### Parameters

Full parameter reference for the `generate_image` tool.

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `prompt` | string | *required* | Description of the image to generate |
| `outputFileName` | string | *required* | Output filename (extension auto-added if missing) |
| `outputType` | enum | `combine` | `file`, `base64`, or `combine` |
| `model` | enum | `NanoBanana3` | See model table above |
| `output_resolution` | string | auto | `1K`, `2K`, `4K`, or `8K` (`NanoBanana3` only); required when `noresize=true` |
| `noresize` | boolean | `false` | Skip post-generation resize and return Gemini native dimensions |
| `aspectRatio` | enum | optional | Required when `noresize=true`; e.g. `1:1`, `16:9`, `4:5` |
| `outputWidth` | integer | required unless `noresize=true` | Final output width in pixels |
| `outputHeight` | integer | required unless `noresize=true` | Final output height in pixels |
| `output_format` | enum | `png` | `png`, `jpg`, `webp` |
| `outputPath` | string | required for `file` / `combine` | Absolute output directory path |
| `transparent` | boolean | `false` | Transparent background (PNG/WebP only) |
| `transparentColor` | string or null | `null` | Color key override for transparency extraction |
| `colorTolerance` | integer | `30` | Transparency color matching tolerance |
| `fringeMode` | enum | `auto` | `auto`, `crisp`, `hd` |
| `resizeMode` | enum | `crop` | `crop`, `stretch`, `letterbox`, `contain` |
| `grounding_type` | enum | `none` | `none`, `text`, `image`, `both` (`NanoBanana3`, `NanoBanana2.1`, `Pro3`) |
| `thinking_mode` | enum | `medium` | `minimal`, `medium`, `high`; `Pro3` accepts `minimal`/`high` and falls back to `minimal` |
| `include_thoughts` | boolean | `false` | Return model reasoning fields when metadata is enabled |
| `include_metadata` | boolean | `false` | Include grounding and reasoning metadata in JSON output |
| `referenceImages` | array | `[]` | Up to 14 local reference files |
| `debug` | boolean | `false` | Save intermediate debug artifacts |

## Why alphabanana?

- **Zero Watermarks:** API-native clean images.
- **Thinking/Grounding Support:** Higher prompt adherence and search-backed accuracy.
- **Production Ready:** Supports transparent WebP and exact aspect ratios for web and game assets.

## Features

- **Nano Banana 3 default** (`gemini-nano-banana-3`, direct 8K and native transparent PNG)
- **Nano Banana 2 Lite** (`Lite3.1`): ultra-fast, cost-effective 1K-only model for quick drafting and low-latency iteration
- **Advanced multi-image reasoning** (up to 14 reference images)
- **Thinking/Grounding support** (`NanoBanana3`, `NanoBanana2.1`, `Pro3`)
- **Transparent PNG/WebP output** (native PNG or chroma-key processing)
- **Multiple output formats**: file, base64, or both
- **Flexible resize modes**: crop, stretch, letterbox, contain

## Example Outputs

These sample outputs were generated with mcp-alphabanana and stored in [images/examples](images/examples).

| Pixel art asset | Reference-image game scene | Photorealistic generation |
| --- | --- | --- |
| ![Pixel art treasure chest](https://raw.githubusercontent.com/tasopen/mcp-alphabanana/main/images/examples/pixel-art-treasure-chest.png) | ![Reference-image dungeon loot scene](https://raw.githubusercontent.com/tasopen/mcp-alphabanana/main/images/examples/reference-image-dungeon-loot.webp) | ![Photorealistic travel poster](https://raw.githubusercontent.com/tasopen/mcp-alphabanana/main/images/examples/photoreal-travel-poster.jpg) |

## Configuration

Configure the `GEMINI_API_KEY` in your MCP configuration (for example, `mcp.json`).

Examples:

- Reference an OS environment variable from `mcp.json`:

```json
{
  "env": {
    "GEMINI_API_KEY": "${env:GEMINI_API_KEY}"
  }
}
```

- Provide the key directly in `mcp.json`:

```json
{
  "env": {
    "GEMINI_API_KEY": "your_api_key_here"
  }
}
```

### VS Code Integration

Add to your VS Code settings (`.vscode/settings.json` or user settings), configuring the server `env` in `mcp.json` or via the VS Code MCP settings.

```json
{
  "mcp": {
    "servers": {
      "mcp-alphabanana": {
        "command": "npx",
        "args": ["-y", "@tasopen/mcp-alphabanana"],
        "env": {
          "GEMINI_API_KEY": "${env:GEMINI_API_KEY}"
        }
      }
    }
  }
}
```

**Optional:** Set a custom fallback directory for write failures by adding `MCP_FALLBACK_OUTPUT` to the `env` object.

## Usage Examples

#### Basic Generation

```json
{
  "prompt": "A pixel art treasure chest, golden trim, wooden texture",
  "outputFileName": "chest",
  "outputType": "base64",
  "outputWidth": 64,
  "outputHeight": 64,
  "transparent": true
}
```

Omitting `model` selects `NanoBanana3`. With the default PNG format and `transparent: true`, the small preview uses native alpha.

#### Native Size Without Resize

```json
{
  "prompt": "A clean app icon with a banana mascot, flat graphic design",
  "outputFileName": "banana-icon-native",
  "outputType": "file",
  "outputPath": "/path/to/output",
  "noresize": true,
  "aspectRatio": "1:1",
  "output_resolution": "1K",
  "output_format": "png"
}
```

With `NanoBanana3`, `1:1` and `1K` return `1024 × 1024` without resizing.

#### Native 8K Transparent PNG

```json
{
  "prompt": "An isolated enamel brooch shaped like a kingfisher in flight, fully in frame",
  "model": "NanoBanana3",
  "outputFileName": "kingfisher-brooch-8k",
  "outputType": "file",
  "outputPath": "/path/to/output",
  "noresize": true,
  "aspectRatio": "9:16",
  "output_resolution": "8K",
  "output_format": "png",
  "transparent": true
}
```

Replace `/path/to/output` with a writable absolute directory (for example, `C:/images` on Windows). The native portrait size is `6120 × 10880`. Leave `transparentColor` unset to preserve the original alpha channel.

#### Advanced (Vertical poster and thinking)

```json
{
  "prompt": "A vertical, photorealistic travel poster advertising Magical Wings Day Tours. A joyful young couple flies high above a breathtaking European countryside at golden hour, holding hands as they soar through a partly cloudy sky. Below them are vineyards, villages, forests, a winding river, and a hilltop medieval castle. The poster uses large, elegant typography with the headline FLY THE COUNTRYSIDE at the top and Magical Wings Day Tours branding near the bottom.",
  "model": "NanoBanana3",
  "output_resolution": "1K",
  "outputFileName": "photoreal-travel-poster",
  "outputType": "file",
  "outputPath": "/path/to/output",
  "outputWidth": 848,
  "outputHeight": 1264,
  "output_format": "jpg",
  "thinking_mode": "high",
  "include_metadata": true
}
```

#### Grounding Sample (Search-backed)

```json
{
  "prompt": "Create a TV news broadcast graphic in English titled YESTERDAY'S TOP STORIES. Use Google Search to find and verify three major world news stories from yesterday (UTC). Show the date and one short, readable headline per story. Use a clean, high-contrast newsroom layout with no real broadcaster logos. Do not invent headlines or details.",
  "model": "NanoBanana3",
  "outputFileName": "yesterday_top_stories",
  "outputType": "file",
  "outputPath": "/path/to/output",
  "outputWidth": 1024,
  "outputHeight": 1024,
  "grounding_type": "text",
  "thinking_mode": "high",
  "include_metadata": true,
  "include_thoughts": true
}
```

This sample enables Google Search grounding and returns grounding and reasoning metadata in JSON.

#### With Reference Images

This example explicitly selects the previous default, `NanoBanana2.1`.

```json
{
  "prompt": "Use the reference image to create a game screen showing an opened treasure chest filled with coins and treasure, 8-bit dungeon crawler style, after-battle reward scene, dungeon corridor background, four-party status UI at the bottom",
  "model": "NanoBanana2.1",
  "output_resolution": "1K",
  "outputFileName": "reference-image-dungeon-loot",
  "outputType": "file",
  "outputPath": "/path/to/output",
  "outputWidth": 600,
  "outputHeight": 448,
  "output_format": "webp",
  "transparent": false,
  "referenceImages": [
    {
      "description": "Treasure chest style reference",
      "filePath": "/path/to/references/pixel-art-treasure-chest.png"
    }
  ]
}
```

## Transparency & Output Formats

- **PNG:** With `NanoBanana3`, `transparent: true`, and no `transparentColor`, the output preserves native alpha, including partial transparency. With `noresize: true`, the native PNG is saved unchanged. Setting `transparentColor` or using another model switches to local chroma-key processing.
- **WebP:** With `transparent: true`, transparency is produced locally using chroma key, even with `NanoBanana3`.
- **JPEG:** Always opaque; `transparent` does not enable alpha.

`colorTolerance` and `fringeMode` only affect chroma-key processing.

## Development

```bash
# Development mode with MCP CLI
npm run dev

# MCP Inspector (Web UI)
npm run inspect

# Build for production
npm run build
```

## License

MIT

