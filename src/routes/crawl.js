import * as cf from '../services/cloudflare-crawl.js'
import * as storage from '../services/storage.js'

export default async function crawlRoutes(fastify) {
  fastify.post('/crawl', async (request, reply) => {
    const body = request.body || {}
    const { url, limit, depth, formats, render, source, maxAge, modifiedSince, jsonOptions, options } = body
    if (!url) return reply.code(400).send({ error: 'url is required' })
    try {
      const jobId = await cf.startCrawl({
        url,
        limit,
        depth,
        formats,
        render,
        source,
        maxAge,
        modifiedSince,
        jsonOptions,
        options,
      })
      await storage.saveCrawlJob(jobId, url, 'running')
      return { jobId }
    } catch (err) {
      fastify.log.error({ err }, 'startCrawl failed')
      return reply.code(500).send({ error: err.message })
    }
  })

  fastify.get('/crawl/:jobId', async (request, reply) => {
    const { jobId } = request.params
    const { status, limit, cursor, save } = request.query
    try {
      const result = await cf.getCrawlResults(jobId, { status, limit, cursor })
      const terminal = ['completed', 'errored', 'cancelled_by_user', 'cancelled_due_to_limits', 'cancelled_due_to_timeout']
      if (terminal.includes(result?.status) && result?.records?.length && save === 'true') {
        await storage.updateCrawlJobStatus(jobId, result.status)
        await storage.saveCrawlRecords(jobId, result.records)
      }
      return result
    } catch (err) {
      fastify.log.error({ err }, 'getCrawlResults failed')
      return reply.code(500).send({ error: err.message })
    }
  })

  fastify.get('/crawl/:jobId/wait', async (request, reply) => {
    const { jobId } = request.params
    const maxAttempts = Number(request.query.maxAttempts) || 60
    const delayMs = Number(request.query.delayMs) || 5000
    const save = request.query.save === 'true'
    try {
      const result = await cf.waitForCrawl(jobId, maxAttempts, delayMs)
      if (result.status === 'completed' && result.records?.length) {
        await storage.updateCrawlJobStatus(jobId, result.status)
        if (save) await storage.saveCrawlRecords(jobId, result.records)
      } else if (result.status !== 'running') {
        await storage.updateCrawlJobStatus(jobId, result.status)
      }
      return result
    } catch (err) {
      fastify.log.error({ err }, 'waitForCrawl failed')
      return reply.code(500).send({ error: err.message })
    }
  })

  fastify.delete('/crawl/:jobId', async (request, reply) => {
    const { jobId } = request.params
    try {
      await cf.cancelCrawl(jobId)
      await storage.updateCrawlJobStatus(jobId, 'cancelled_by_user')
      return { cancelled: true }
    } catch (err) {
      fastify.log.error({ err }, 'cancelCrawl failed')
      return reply.code(500).send({ error: err.message })
    }
  })
}
