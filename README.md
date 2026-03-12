# CrawlerKB

A standalone crawler service using [Cloudflare Browser Rendering](/crawl) API, with Supabase storage for crawl jobs and records. Use as a knowledge base foundation or integrate with RAG pipelines.

## Setup

1. Copy `.env.example` to `.env` and fill in:
   - `CLOUDFLARE_ACCOUNT_ID` — from [Cloudflare Dashboard](https://dash.cloudflare.com/) → Workers & Pages → Browser Rendering
   - `CLOUDFLARE_API_TOKEN` — API token with Browser Rendering edit permission
   - `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` — Supabase project credentials

2. Run the schema in Supabase SQL Editor: `src/db/schema.sql`

3. `npm install && npm start` (default port 3001)

## API

| Method | Path | Description |
|--------|------|-------------|
| POST | `/crawl` | Start crawl. Body: `{ url, limit?, depth?, formats?, render?, options? }` |
| GET | `/crawl/:jobId` | Status/results. Query: `?status=completed&limit=10&cursor=…&save=true` |
| GET | `/crawl/:jobId/wait` | Poll until done. Query: `?save=true&maxAttempts=60&delayMs=5000` |
| DELETE | `/crawl/:jobId` | Cancel job |

## Example

```bash
# Start a crawl
curl -X POST http://localhost:3001/crawl -H "Content-Type: application/json" -d '{"url":"https://example.com/docs","limit":10,"formats":["markdown"]}'
# {"jobId":"..."}

# Wait and save results
curl "http://localhost:3001/crawl/JOB_ID/wait?save=true"
```
