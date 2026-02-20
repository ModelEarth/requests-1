# “Arts Engine” with X.ai Rust API (Codex Build)

Develop a high-performance text, image and video generation tool using the **X.ai (Grok) API** via a Rust backend. The app serves a JamStack frontend from `requests/codex`.

## Session Timing

- Start time: `2026-02-20 02:35:12 EST`
- End time: `2026-02-20 02:44:51 EST`
- Total time: `00:09:39`

## Progress Checkboxes

- [x] Copy `requests/PLAN.md` to `requests/codex/PLAN.md`
- [x] Build new frontend in `requests/codex/index.html` from localsite template conventions
- [x] Add modern rounded borderless panel system with panel menu toggles on every panel
- [x] Add `.dark` mode styles and container-query responsive behavior
- [x] Implement prompt input + CSV prompt queue + prompt selection
- [x] Implement text/image/video actions with 5 aspect ratio defaults and cached settings
- [x] Integrate GitHub token UI reuse from `projects/js/issues.js`
- [x] Implement GitHub publish action for generated output JSON
- [x] Add map-context panel reusing existing `team/projects/map` interface
- [x] Create independent Rust API in `requests/codex/rust-api`
- [x] Implement `GenerativeModel` trait and provider selection scaffold (xai/openai/gemini/claude)
- [x] Implement xAI provider with `api_xai` for text/models and REST for image/video endpoints
- [x] Implement async video status polling endpoint
- [x] Update `docker/.env.example` with `XAI_API_KEY`
- [x] Compile backend (`cargo check`, `cargo build`) and run health smoke test

## Guidance and Rust API References

File paths start from webroot:

- `AGENTS.md`
- `localsite/AGENTS.md`
- `team/AGENTS.md`
- `https://docs.rs/api_xai/latest/api_xai/`

## Objective

Implement a practical xAI-backed generation stack with clear extension points:

- Text generation through `api_xai` crate (`chat/completions`)
- Model listing through `api_xai` crate (`models`)
- Image generation through xAI REST (`images/generations`)
- Video generation through xAI REST (`video/generations`) and status polling (`video/generations/{id}`)
- Trait-based provider architecture for future OpenAI/Gemini/Claude support

## Implemented Frontend

Path: `requests/codex/index.html`

- Static JamStack page using localsite/base.css and localsite.js conventions.
- Rounded borderless panels with per-panel toggle menu (Expand/Close/etc.) using `addPanelMenu`.
- Container-query responsive layout based on parent width (not viewport breakpoints).
- `.dark` mode styles in `requests/codex/css/app.css`.
- Prompt composer + CSV loader + selectable prompt queue.
- Generation settings (models, temperature, max tokens, aspect ratio, system prompt).
- Output panel with model/usage metadata and location extraction hints.
- Storyboard gallery panel for image/video URLs returned by API.
- Map-context panel using existing team map route:
  - `/team/projects/map/#show=liaisons&id=5`
- GitHub token widget reuse:
  - `<link rel="stylesheet" href="/projects/css/issues.css">`
  - `<script src="/projects/js/issues.js"></script>`
  - `<div id="issues-root"></div>`
- Publish action writes latest output JSON to user-selected GitHub repo path using cached token.
- Settings and latest output cached in browser localStorage.

## Implemented Backend

Path: `requests/codex/rust-api`

### Why independent from team Rust

Team backend is large and CRM-focused. For speed and low risk, this build uses an isolated Rust service in `requests/codex/rust-api` while preserving integration compatibility via trait-based providers and shared `.env` key names.

### Provider design

- `GenerativeModel` trait in `src/providers/mod.rs`
- `xai` provider in `src/providers/xai.rs`
- stubs for `openai`, `gemini`, `claude` routing through `src/providers/stub.rs`
- runtime provider select via `GEN_MODEL_PROVIDER` (default `xai`)

### Endpoints

- `GET /api/health`
- `GET /api/models`
- `POST /api/generate/text`
- `POST /api/generate/image`
- `POST /api/generate/video`
- `GET /api/generate/video/{id}`

### xAI implementation details

- `api_xai` crate is used for:
  - `client.chat().create(...)`
  - `client.models().list()`
- direct REST calls used for:
  - `POST /images/generations`
  - `POST /video/generations`
  - `GET /video/generations/{id}`
- response parser extracts IDs, status, URLs, and raw payload passthrough for UI flexibility.

### Environment and keys

- `.env` loading checks local and docker-relative paths.
- Required for xAI provider:
  - `XAI_API_KEY`
- Added to root `docker/.env.example`:
  - `XAI_API_KEY=your-xai-api-key`

## Integration Recommendations with `team`

- Keep this service modular and call from frontend directly for media generation workflows.
- If merging into `team` later, move provider trait + xAI provider as a separate module and keep endpoint contracts unchanged.
- Continue using shared `.env` key naming so both services can coexist.

## Usage Tests Completed

1. `cargo check` in `requests/codex/rust-api` passed.
2. `cargo build` in `requests/codex/rust-api` passed.
3. Runtime smoke test with local key format:
   - `GET /api/health` returned `{"ok":true,"provider":"xai","message":"Arts Engine API is ready"}`.
4. Frontend JS syntax check:
   - `node --check requests/codex/js/app.js` passed.

## Files Added/Updated

- `requests/codex/PLAN.md`
- `requests/codex/index.html`
- `requests/codex/css/app.css`
- `requests/codex/js/app.js`
- `requests/codex/README.md`
- `requests/codex/rust-api/Cargo.toml`
- `requests/codex/rust-api/.env.example`
- `requests/codex/rust-api/src/main.rs`
- `requests/codex/rust-api/src/config.rs`
- `requests/codex/rust-api/src/error.rs`
- `requests/codex/rust-api/src/models.rs`
- `requests/codex/rust-api/src/providers/mod.rs`
- `requests/codex/rust-api/src/providers/stub.rs`
- `requests/codex/rust-api/src/providers/xai.rs`
- `docker/.env.example` (added `XAI_API_KEY` line)
