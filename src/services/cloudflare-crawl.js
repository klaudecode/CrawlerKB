const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID
const API_TOKEN = process.env.CLOUDFLARE_API_TOKEN
const BASE = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/browser-rendering/crawl`

async function fetchApi(method, path, body = null) {
  const url = path.startsWith('http') ? path : `${BASE}${path}`
  const opts = {
    method,
    headers: {
      Authorization: `Bearer ${API_TOKEN}`,
    },
  }
  if (body && (method === 'POST' || method === 'PUT')) {
    opts.headers['Content-Type'] = 'application/json'
    opts.body = JSON.stringify(body)
  }
  const res = await fetch(url, opts)
  const data = await res.json()
  if (!res.ok) throw new Error(data.errors?.[0]?.message || `HTTP ${res.status}`)
  return data
}

export async function startCrawl(options) {
  const { url, limit, depth, formats, render, source, maxAge, modifiedSince, jsonOptions, options: crawlOptions } = options
  if (!url || typeof url !== 'string') throw new Error('url is required')
  const body = { url }
  if (limit != null) body.limit = limit
  if (depth != null) body.depth = depth
  if (formats?.length) body.formats = formats
  if (typeof render === 'boolean') body.render = render
  if (source) body.source = source
  if (maxAge != null) body.maxAge = maxAge
  if (modifiedSince != null) body.modifiedSince = modifiedSince
  if (jsonOptions) body.jsonOptions = jsonOptions
  if (crawlOptions) body.options = crawlOptions

  const data = await fetchApi('POST', '', body)
  return data.result
}

export async function getCrawlStatus(jobId) {
  const data = await fetchApi('GET', `/${jobId}?limit=1`)
  return data.result
}

export async function getCrawlResults(jobId, opts = {}) {
  const { status, limit, cursor } = opts
  const params = new URLSearchParams()
  if (status) params.set('status', status)
  if (limit != null) params.set('limit', String(limit))
  if (cursor != null) params.set('cursor', String(cursor))
  const qs = params.toString()
  const path = `/${jobId}${qs ? `?${qs}` : ''}`
  const data = await fetchApi('GET', path)
  return data.result
}

export async function cancelCrawl(jobId) {
  const res = await fetch(`${BASE}/${jobId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${API_TOKEN}` },
  })
  if (!res.ok) {
    const data = await res.json()
    throw new Error(data.errors?.[0]?.message || `HTTP ${res.status}`)
  }
  return { cancelled: true }
}

export async function waitForCrawl(jobId, maxAttempts = 60, delayMs = 5000) {
  for (let i = 0; i < maxAttempts; i++) {
    const result = await getCrawlStatus(jobId)
    const status = result?.status
    if (status && status !== 'running') return result
    await new Promise((r) => setTimeout(r, delayMs))
  }
  throw new Error('Crawl job did not complete within timeout')
}
