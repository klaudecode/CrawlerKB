import supabase from '../db/supabase.js'

export async function saveCrawlJob(jobId, url, status = 'running') {
  const { data, error } = await supabase
    .from('crawl_jobs')
    .upsert({ job_id: jobId, url, status }, { onConflict: 'job_id', ignoreDuplicates: false })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateCrawlJobStatus(jobId, status) {
  const { data, error } = await supabase
    .from('crawl_jobs')
    .update({ status })
    .eq('job_id', jobId)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function saveCrawlRecords(jobId, records) {
  if (!records?.length) return []
  const rows = records.map((r) => ({
    job_id: jobId,
    url: r.url,
    status: r.status,
    content_markdown: r.markdown ?? null,
    content_html: r.html ?? null,
    metadata: r.metadata ?? null,
  }))
  const { data, error } = await supabase.from('crawl_records').insert(rows).select()
  if (error) throw error
  return data
}

export async function getCrawlJobByJobId(jobId) {
  const { data, error } = await supabase.from('crawl_jobs').select('*').eq('job_id', jobId).single()
  if (error && error.code !== 'PGRST116') throw error
  return data
}

export async function getCrawlRecordsByJobId(jobId, opts = {}) {
  let q = supabase.from('crawl_records').select('*').eq('job_id', jobId).order('id', { ascending: true })
  if (opts.status) q = q.eq('status', opts.status)
  if (opts.limit) q = q.limit(opts.limit)
  const { data, error } = await q
  if (error) throw error
  return data
}
