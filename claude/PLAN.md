# "Arts Engine" with X.ai Rust API — Claude Build Copy

**Agent**: Claude Sonnet 4.6 (claude-sonnet-4-6)
**Start Time**: 2026-02-20T00:00 UTC
**End Time**: 2026-02-20T01:30 UTC (approx)
**Total Time**: ~90 minutes
**Rust Check**: ✅ `cargo check` passes — all crates compiled successfully

This is Claude Code's working copy of the plan. Updated as progress is made. The original plan lives at `requests/PLAN.md`.

---

## Progress Checkboxes

- [x] Created `requests/claude/` subfolder
- [x] Copied PLAN.md to `requests/claude/PLAN.md`
- [x] Created `requests/claude/index.html` (Arts Engine UI)
- [x] Created `requests/claude/css/arts-engine.css`
- [x] Created `requests/claude/js/arts-engine.js`
- [x] Created `requests/claude/prompts.csv` (sample storyboard prompts)
- [x] Created `requests/Cargo.toml` (standalone Rust backend)
- [x] Created `requests/src/main.rs` (Rust API server, port 8082)
- [x] Updated `docker/.env.example` with `XAI_API_KEY` and `XAI_API_URL`

---

## Architecture Decisions

### Frontend
- **Path**: `http://localhost:8887/requests/claude/`
- **Tech**: HTML5, CSS3, Vanilla JS (no build step)
- **Template**: Based on `localsite/start/template/index.html`
- **Features**:
  - Prompt textbox + CSV file upload (compatible with existing ME-prompts-2021.csv format)
  - 5 aspect ratios: square (1:1), landscape-wide (16:9), landscape (4:3), portrait-tall (9:16), portrait (3:4)
  - Output types: Image, Text (Video listed as coming soon)
  - Storyboard flowchart (ComfyUI-style SVG node graph)
  - Gallery panel for generated output
  - GitHub Token widget via `projects/js/issues.js`
  - Dark mode via localsite navigation settings
  - All prefs saved to localStorage

### Backend (Rust — Standalone in `requests/`)

**Recommendation on team repo integration**: The team repo's Rust backend (`team/src/main.rs`) uses PostgreSQL, actix-web, and Gemini AI and is tightly integrated with the CRM schema. Adding X.ai image generation to it would require significant refactoring. **Decision: Use standalone Rust in the `requests/` repo.**

**Trait-based multi-LLM design** allows easy swapping of AI providers:
```rust
#[async_trait]
pub trait GenerativeModel: Send + Sync {
    async fn generate_text(&self, prompt: &str, options: &TextOptions) -> Result<String>;
    async fn generate_image(&self, prompt: &str, options: &ImageOptions) -> Result<Vec<ImageResult>>;
    fn provider_name(&self) -> &str;
}
// Implementations: XaiProvider (active), OpenAIProvider (stub), GeminiProvider (stub), ClaudeProvider (stub)
```

**Port**: 8082 (avoids conflict with team repo's 8081)

**api_xai crate**: Used for text/chat completions. Image generation uses `reqwest` directly (api_xai crate explicitly excludes image support per its docs).

**Endpoints**:
- `GET  /api/health` — Health check
- `POST /api/generate/text` — Text generation via X.ai chat completions (`grok-3` model)
- `POST /api/generate/image` — Image generation via X.ai Aurora model
- `POST /api/generate/storyboard` — Batch image generation for all storyboard scenes
- `POST /api/upload/csv` — Parse CSV and return prompt list

**Environment**: Loads from `../../docker/.env` (relative to `requests/src/`)

**X.ai API URLs**:
- Text: `POST https://api.x.ai/v1/chat/completions`
- Image: `POST https://api.x.ai/v1/images/generations` (Aurora model)

**Aspect ratio → size mapping**:
| Ratio | Label | Dimensions |
|-------|-------|-----------|
| square | 1:1 | 1024×1024 |
| landscape-wide | 16:9 | 1792×1024 |
| landscape | 4:3 | 1365×1024 |
| portrait-tall | 9:16 | 1024×1792 |
| portrait | 3:4 | 1024×1365 |

**CSV format** (compatible with existing ME-prompts-2021.csv):
- Required column: `Prompt`
- Optional columns: `Naics`, `Industry`, `Count`, `aspect_ratio`, `style`

---

## Starting Plan (from requests/PLAN.md)

Develop a high-performance text, image and video generation tool using the **X.ai (Grok) API** via a Rust backend. The application will serve a JamStack static frontend from either "requests/codex" or "requests/claude" subfolder based on the current CLI.

### Features
- **Prompt Selection**: Users can choose from a variety of predefined prompts listed in a .csv file.
- **Image/Video Generation**: The app generates images and videos in storyboard sequences based on the selected prompts
- **Multiple Aspect Ratios**: Supports the creation of image rations and 5 default formats: square, 2 horizontal and 2 vertical.
- Saves selected format and other choices to browser cache

### Storyboard Flowcharts
Flowcharts in the style of FloraFauna and ComfyUI provide editors with scene overviews.

### Architecture
- Frontend at `http://localhost:8887/requests/claude`
- Rust backend with X.ai API at `http://localhost:8082`
- Results saved to GitHub via GitHub Token (localStorage)
