-- CrawlerKB schema (run in Supabase SQL editor or migration tool)

create table if not exists crawl_jobs (
  id bigint generated always as identity primary key,
  job_id text not null unique,
  url text not null,
  status text not null default 'running',
  created_at timestamptz not null default now()
);

create index if not exists idx_crawl_jobs_job_id on crawl_jobs (job_id);
create index if not exists idx_crawl_jobs_created_at on crawl_jobs (created_at desc);

create table if not exists crawl_records (
  id bigint generated always as identity primary key,
  job_id text not null,
  url text not null,
  status text not null,
  content_markdown text,
  content_html text,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_crawl_records_job_id on crawl_records (job_id);
create index if not exists idx_crawl_records_url on crawl_records (url);
