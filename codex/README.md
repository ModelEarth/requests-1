# Arts Engine (Codex Build)

Static frontend: `http://localhost:8887/requests/codex/`

Rust API (xAI): `http://localhost:8091`

## Start the Rust API

```bash
cd requests/codex/rust-api
cp .env.example .env
# add XAI_API_KEY, or use docker/.env in webroot
CARGO_HOME=/tmp/cargo-home cargo run
```

## Endpoints

- `GET /api/health`
- `GET /api/models`
- `POST /api/generate/text`
- `POST /api/generate/image`
- `POST /api/generate/video`
- `GET /api/generate/video/{id}`

## Notes

- Text generation uses `api_xai` crate (`chat/completions`, `models`).
- Image/video generation use xAI REST endpoints (`images/generations`, `video/generations`).
- The provider trait includes stubs for OpenAI, Gemini, and Claude for future extension.
