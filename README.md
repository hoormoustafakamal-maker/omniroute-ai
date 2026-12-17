# OmniRoute

OmniRoute is a dependency-free API gateway for OpenAI-compatible AI providers.
It exposes a common `/v1/chat/completions` endpoint and routes requests by
configured model or provider header.

## Start

```bash
cp .env.example .env
# Edit .env with provider URLs and API keys
npm start
```

Set `OMNIROUTE_PROVIDERS` to a comma-separated list. For each provider,
configure:

```text
OMNIROUTE_<PROVIDER>_URL
OMNIROUTE_<PROVIDER>_API_KEY
OMNIROUTE_<PROVIDER>_MODELS
```

Provider names in `OMNIROUTE_PROVIDERS` may contain letters, numbers, and
hyphens. OmniRoute normalizes them to lowercase environment-key segments.

## Use

```bash
curl http://localhost:3000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "x-omniroute-provider: openai" \
  -d '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"Hello"}]}'
```

List configured models:

```bash
curl http://localhost:3000/v1/models
```

Health:

```bash
curl http://localhost:3000/health
```

## Test

```bash
npm test
```
