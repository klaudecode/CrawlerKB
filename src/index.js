import 'dotenv/config'
import Fastify from 'fastify'
import crawlRoutes from './routes/crawl.js'

const REQUIRED_ENV = ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN', 'SUPABASE_URL', 'SUPABASE_SERVICE_KEY']
const missing = REQUIRED_ENV.filter((key) => !process.env[key])
if (missing.length > 0) {
  console.error(`Missing required environment variables:\n  ${missing.join('\n  ')}`)
  console.error('Copy .env.example to .env and fill in all values.')
  process.exit(1)
}

const fastify = Fastify({ logger: true })

fastify.register(crawlRoutes)

fastify.get('/', async () => ({ status: 'CrawlerKB running', version: '1.0.0' }))
fastify.get('/health', async () => ({ status: 'ok' }))

const PORT = Number(process.env.PORT) || 3001
fastify.listen({ port: PORT, host: '0.0.0.0' }, (err) => {
  if (err) {
    fastify.log.error(err)
    process.exit(1)
  }
  fastify.log.info(`CrawlerKB listening on port ${PORT}`)
})
