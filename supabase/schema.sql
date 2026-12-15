-- Cedar Healthcare Supabase schema.
-- Run in the Supabase SQL Editor. Supabase Auth and Storage are managed services;
-- this file creates the app's public tables, access policies, and image bucket.

-- Public website data and admin-managed records.
create table if not exists public.care_requests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  contact text not null,
  whatsapp_number text,
  message text not null,
  request_type text not null default 'general',
  relationship text,
  service_zip_code text,
  requested_services text[] not null default '{}'::text[],
  desired_start text,
  additional_details text,
  created_at timestamptz not null default now()
);

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_name text not null,
  referrer_contact text not null,
  referrer_whatsapp text,
  referred_person_name text not null,
  relationship text not null check (relationship in ('Family member', 'Friend', 'Healthcare professional', 'Community organization', 'Other')),
  referred_person_contact text,
  support_needs text not null,
  additional_context text not null default '',
  consent_to_share boolean not null check (consent_to_share = true),
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at timestamptz not null default now()
);
create index if not exists referrals_created_at_idx on public.referrals(created_at desc);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.testimonial_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  relationship text not null,
  story text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  relationship text not null,
  story text not null,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.caregiver_applications (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  full_name text not null,
  email text not null,
  phone text not null,
  gender text not null,
  role text not null,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

-- Editable CMS content and newsletter delivery history.
create table if not exists public.site_content (
  id integer primary key default 1 check (id = 1),
  draft jsonb not null default '{}'::jsonb,
  published jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create table if not exists public.newsletter_campaigns (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  body text not null,
  recipient_count integer not null default 0,
  sent_at timestamptz not null default now()
);

create table if not exists public.api_rate_limits (
  bucket_key text primary key,
  window_started_at timestamptz not null default now(),
  request_count integer not null check (request_count > 0)
);
create index if not exists api_rate_limits_window_started_at_idx
  on public.api_rate_limits(window_started_at);

-- Daily aggregates contain no visitor, IP, or browser identifiers.
create table if not exists public.visitor_analytics (
  visit_date date not null,
  page text not null check (page in ('/', '/about', '/services', '/careers', '/contact', '/referrals', '/assessment', '/privacy', '/terms')),
  section text not null default '' check (section = '' or section ~ '^[a-z0-9-]{1,60}$'),
  device_type text not null check (device_type in ('mobile', 'tablet', 'desktop')),
  country text not null check (country ~ '^[A-Z]{2}$'),
  region text not null check (region = 'unknown' or region ~ '^[A-Za-z0-9 -]{1,64}$'),
  visit_count bigint not null default 1 check (visit_count > 0),
  expires_at timestamptz not null default (now() + interval '30 days'),
  primary key (visit_date, page, section, device_type, country, region)
);
create index if not exists visitor_analytics_expires_at_idx
  on public.visitor_analytics(expires_at);

create or replace function public.record_visitor_analytics(
  p_visit_date date,
  p_page text,
  p_section text,
  p_device_type text,
  p_country text,
  p_region text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_visit_date is null
    or p_page is null
    or p_section is null
    or p_device_type is null
    or p_country is null
    or p_region is null
    or p_page not in ('/', '/about', '/services', '/careers', '/contact', '/referrals', '/assessment', '/privacy', '/terms')
    or (p_section <> '' and p_section !~ '^[a-z0-9-]{1,60}$')
    or p_device_type not in ('mobile', 'tablet', 'desktop')
    or p_country !~ '^[A-Z]{2}$'
    or (p_region <> 'unknown' and p_region !~ '^[A-Za-z0-9 -]{1,64}$') then
    raise exception 'Invalid visitor analytics dimensions.' using errcode = '22023';
  end if;

  delete from public.visitor_analytics where expires_at <= now();
  insert into public.visitor_analytics as current_analytics (
    visit_date, page, section, device_type, country, region, visit_count, expires_at
  )
  values (
    p_visit_date, p_page, p_section, p_device_type, p_country, p_region, 1, now() + interval '30 days'
  )
  on conflict (visit_date, page, section, device_type, country, region)
  do update set
    visit_count = current_analytics.visit_count + 1,
    expires_at = excluded.expires_at;
end;
$$;
revoke all on function public.record_visitor_analytics(date, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.record_visitor_analytics(date, text, text, text, text, text) to service_role;

alter table public.care_requests enable row level security;
alter table public.referrals enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.testimonial_submissions enable row level security;
alter table public.testimonials enable row level security;
alter table public.caregiver_applications enable row level security;
alter table public.site_content enable row level security;
alter table public.newsletter_campaigns enable row level security;
alter table public.api_rate_limits enable row level security;
alter table public.visitor_analytics enable row level security;

alter table public.care_requests
  add column if not exists status text not null default 'new',
  add column if not exists whatsapp_number text,
  add column if not exists request_type text not null default 'general',
  add column if not exists relationship text,
  add column if not exists service_zip_code text,
  add column if not exists requested_services text[] not null default '{}'::text[],
  add column if not exists desired_start text,
  add column if not exists additional_details text;
alter table public.testimonial_submissions
  add column if not exists rating smallint not null default 5,
  add column if not exists location text;
alter table public.testimonials
  add column if not exists rating smallint not null default 5,
  add column if not exists location text,
  add column if not exists is_published boolean not null default false;

alter table public.caregiver_applications
  add column if not exists reference_code text,
  add column if not exists full_name text,
  add column if not exists email text,
  add column if not exists phone text,
  add column if not exists gender text,
  add column if not exists role text,
  add column if not exists status text,
  add column if not exists created_at timestamptz;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'caregiver_applications' and column_name = 'city'
  ) then
    alter table public.caregiver_applications alter column city drop not null;
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'caregiver_applications' and column_name = 'experience'
  ) then
    alter table public.caregiver_applications alter column experience drop not null;
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'caregiver_applications' and column_name = 'availability'
  ) then
    alter table public.caregiver_applications alter column availability drop not null;
  end if;
end;
$$;

with missing_references as (
  select
    id,
    to_char(coalesce(created_at, now()), 'YY') as application_year,
    upper(replace(gen_random_uuid()::text, '-', '')) as token
  from public.caregiver_applications
  where reference_code is null
)
update public.caregiver_applications as application
set reference_code = 'CED-' || missing_references.application_year || '-'
  || substr(missing_references.token, 1, 5) || '-'
  || substr(missing_references.token, 6, 5)
from missing_references
where application.id = missing_references.id;

alter table public.caregiver_applications
  alter column reference_code set not null;

create unique index if not exists caregiver_applications_reference_code_key
  on public.caregiver_applications(reference_code);

update public.caregiver_applications
set status = 'new'
where status is null;
alter table public.caregiver_applications
  alter column status set default 'new',
  alter column status set not null,
  alter column created_at set default now();

alter table public.site_content
  add column if not exists draft jsonb not null default '{}'::jsonb,
  add column if not exists published jsonb not null default '{}'::jsonb,
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists published_at timestamptz;

alter table public.newsletter_campaigns
  add column if not exists subject text not null default '',
  add column if not exists body text not null default '',
  add column if not exists recipient_count integer not null default 0,
  add column if not exists sent_at timestamptz not null default now();

-- Normalize an older UUID-keyed CMS table to the integer singleton ID used by
-- the admin console. Merge JSON content first so existing drafts and published
-- sections are retained when consolidating legacy rows.
do $$
declare
  id_type oid;
  id_attnum smallint;
  keep_uuid uuid;
  item record;
  saved_draft jsonb := '{}'::jsonb;
  saved_published jsonb := '{}'::jsonb;
  saved_updated_at timestamptz;
  saved_published_at timestamptz;
  existing_constraint record;
begin
  select attribute.atttypid, attribute.attnum
  into id_type, id_attnum
  from pg_attribute as attribute
  where attribute.attrelid = 'public.site_content'::regclass
    and attribute.attname = 'id'
    and not attribute.attisdropped;

  if id_type = 'uuid'::regtype then
    if exists (
      select 1
      from pg_constraint as constraint_row
      where constraint_row.contype = 'f'
        and constraint_row.confrelid = 'public.site_content'::regclass
        and id_attnum = any (constraint_row.confkey)
    ) then
      raise exception 'Cannot convert public.site_content.id because another table references it.';
    end if;

    for item in
      select content.draft, content.published, content.updated_at, content.published_at
      from public.site_content as content
      order by content.updated_at asc nulls first, content.id::text
    loop
      saved_draft := saved_draft || coalesce(item.draft, '{}'::jsonb);
      saved_published := saved_published || coalesce(item.published, '{}'::jsonb);
      saved_updated_at := greatest(saved_updated_at, item.updated_at);
      saved_published_at := greatest(saved_published_at, item.published_at);
    end loop;

    select content.id
    into keep_uuid
    from public.site_content as content
    order by content.updated_at desc nulls last, content.id::text
    limit 1;

    if keep_uuid is not null then
      delete from public.site_content where id <> keep_uuid;
    end if;

    alter table public.site_content alter column id drop default;

    for existing_constraint in
      select constraint_row.conname
      from pg_constraint as constraint_row
      where constraint_row.conrelid = 'public.site_content'::regclass
        and constraint_row.contype in ('p', 'c')
        and id_attnum = any (constraint_row.conkey)
    loop
      execute format(
        'alter table public.site_content drop constraint %I',
        existing_constraint.conname
      );
    end loop;

    alter table public.site_content
      alter column id type integer using 1;
    alter table public.site_content
      alter column id set default 1;

    update public.site_content
    set draft = saved_draft,
        published = saved_published,
        updated_at = coalesce(saved_updated_at, updated_at),
        published_at = coalesce(saved_published_at, published_at),
        id = 1;

    alter table public.site_content
      add constraint site_content_pkey primary key (id);
    alter table public.site_content
      add constraint site_content_singleton_id_check check (id = 1);
  elsif id_type <> 'integer'::regtype then
    raise exception 'Unsupported public.site_content.id type: %', format_type(id_type, null);
  end if;
end;
$$;

-- Backfill and enforce defaults for records created before these fields existed.
update public.care_requests
set status = 'new'
where status is null;
update public.care_requests
set request_type = 'general'
where request_type is null;
update public.care_requests
set requested_services = '{}'::text[]
where requested_services is null;
alter table public.care_requests
  alter column status set default 'new',
  alter column status set not null,
  alter column request_type set default 'general',
  alter column request_type set not null,
  alter column requested_services set default '{}'::text[],
  alter column requested_services set not null;
-- Older requests have no WhatsApp value; keep it null rather than assuming
-- their general contact detail is a WhatsApp number.

update public.testimonial_submissions
set rating = 5
where rating is null;
alter table public.testimonial_submissions
  alter column rating set default 5,
  alter column rating set not null;

update public.testimonials
set rating = 5
where rating is null;
update public.testimonials
set is_published = false
where is_published is null;
alter table public.testimonials
  alter column rating set default 5,
  alter column rating set not null,
  alter column is_published set default false,
  alter column is_published set not null;

update public.site_content
set draft = '{}'::jsonb
where draft is null;
update public.site_content
set published = '{}'::jsonb
where published is null;
update public.site_content
set updated_at = now()
where updated_at is null;
alter table public.site_content
  alter column draft set default '{}'::jsonb,
  alter column draft set not null,
  alter column published set default '{}'::jsonb,
  alter column published set not null,
  alter column updated_at set default now(),
  alter column updated_at set not null;

update public.newsletter_campaigns
set subject = ''
where subject is null;
update public.newsletter_campaigns
set body = ''
where body is null;
update public.newsletter_campaigns
set recipient_count = 0
where recipient_count is null;
update public.newsletter_campaigns
set sent_at = now()
where sent_at is null;
alter table public.newsletter_campaigns
  alter column subject set default '',
  alter column subject set not null,
  alter column body set default '',
  alter column body set not null,
  alter column recipient_count set default 0,
  alter column recipient_count set not null,
  alter column sent_at set default now(),
  alter column sent_at set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'care_requests_status_check'
      and conrelid = 'public.care_requests'::regclass
  ) then
    alter table public.care_requests
      add constraint care_requests_status_check check (status in ('new', 'replied'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'care_requests_request_type_check'
      and conrelid = 'public.care_requests'::regclass
  ) then
    alter table public.care_requests
      add constraint care_requests_request_type_check check (request_type in ('general', 'assessment'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'care_requests_relationship_check'
      and conrelid = 'public.care_requests'::regclass
  ) then
    alter table public.care_requests
      add constraint care_requests_relationship_check check (
        relationship is null
        or relationship in ('Self', 'Family member', 'Friend', 'Healthcare professional', 'Other')
      );
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'care_requests_service_zip_code_check'
      and conrelid = 'public.care_requests'::regclass
  ) then
    alter table public.care_requests
      add constraint care_requests_service_zip_code_check check (
        service_zip_code is null or service_zip_code ~ '^[0-9]{5}(-[0-9]{4})?$'
      );
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'care_requests_requested_services_check'
      and conrelid = 'public.care_requests'::regclass
  ) then
    alter table public.care_requests
      add constraint care_requests_requested_services_check check (
        cardinality(requested_services) <= 5
        and requested_services <@ array[
          'Personal care and daily routines',
          'Companionship',
          'Meal preparation',
          'Light housekeeping and errands',
          'Flexible or around-the-clock scheduling'
        ]::text[]
      );
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'care_requests_desired_start_check'
      and conrelid = 'public.care_requests'::regclass
  ) then
    alter table public.care_requests
      add constraint care_requests_desired_start_check check (
        desired_start is null
        or desired_start in ('As soon as possible', 'Within the next month', 'Planning ahead', 'Not sure')
      );
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'care_requests_additional_details_check'
      and conrelid = 'public.care_requests'::regclass
  ) then
    alter table public.care_requests
      add constraint care_requests_additional_details_check check (
        additional_details is null or char_length(additional_details) <= 1000
      );
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'testimonial_submissions_rating_check'
      and conrelid = 'public.testimonial_submissions'::regclass
  ) then
    alter table public.testimonial_submissions
      add constraint testimonial_submissions_rating_check check (rating between 1 and 5);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'testimonials_rating_check'
      and conrelid = 'public.testimonials'::regclass
  ) then
    alter table public.testimonials
      add constraint testimonials_rating_check check (rating between 1 and 5);
  end if;
end;
$$;

alter table public.visitor_analytics
  drop constraint if exists visitor_analytics_page_check;
alter table public.visitor_analytics
  add constraint visitor_analytics_page_check check (
    page in ('/', '/about', '/services', '/careers', '/contact', '/referrals', '/assessment', '/privacy', '/terms')
  );

create or replace function public.is_cedar_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select auth.uid() = 'bb9a9a8e-83b6-4c7a-b101-dcfdfe9fd20c'::uuid;
$$;

create or replace function public.consume_api_rate_limit(
  p_bucket_key text,
  p_max_requests integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_count integer;
begin
  if p_bucket_key is null
    or p_bucket_key !~ '^[a-f0-9]{64}$'
    or p_max_requests is null
    or p_max_requests < 1
    or p_window_seconds is null
    or p_window_seconds < 1 then
    raise exception 'Invalid rate limit parameters.';
  end if;

  insert into public.api_rate_limits as current_bucket (bucket_key, window_started_at, request_count)
  values (p_bucket_key, now(), 1)
  on conflict (bucket_key) do update
  set request_count = case
        when current_bucket.window_started_at <= now() - pg_catalog.make_interval(secs => p_window_seconds) then 1
        else current_bucket.request_count + 1
      end,
      window_started_at = case
        when current_bucket.window_started_at <= now() - pg_catalog.make_interval(secs => p_window_seconds) then now()
        else current_bucket.window_started_at
      end
  returning request_count into current_count;

  if random() < 0.01 then
    delete from public.api_rate_limits
    where window_started_at < now() - interval '1 day';
  end if;

  return current_count <= p_max_requests;
end;
$$;

revoke all on function public.is_cedar_admin() from public;
grant execute on function public.is_cedar_admin() to anon, authenticated, service_role;
revoke all on function public.consume_api_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_api_rate_limit(text, integer, integer) to service_role;

-- Only server-side service_role routes may accept public form submissions.
grant usage on schema public to anon, authenticated, service_role;

revoke all on public.care_requests from public, anon, authenticated;
revoke all on public.referrals from public, anon, authenticated;
revoke all on public.newsletter_subscribers from public, anon, authenticated;
revoke all on public.testimonial_submissions from public, anon, authenticated;
revoke all on public.testimonials from public, anon, authenticated;
revoke all on public.caregiver_applications from public, anon, authenticated;
revoke all on public.site_content from public, anon, authenticated;
revoke all on public.newsletter_campaigns from public, anon, authenticated;
revoke all on public.api_rate_limits from public, anon, authenticated;
revoke all on public.visitor_analytics from public, anon, authenticated;

grant all on public.care_requests to service_role;
grant all on public.referrals to service_role;
grant all on public.newsletter_subscribers to service_role;
grant all on public.testimonial_submissions to service_role;
grant all on public.testimonials to service_role;
grant all on public.caregiver_applications to service_role;
grant all on public.site_content to service_role;
grant all on public.newsletter_campaigns to service_role;
grant all on public.api_rate_limits to service_role;
grant all on public.visitor_analytics to service_role;

grant select, update, delete on public.care_requests to authenticated;
grant select, update, delete on public.referrals to authenticated;
grant select on public.newsletter_subscribers to authenticated;
grant select, update, delete on public.testimonial_submissions to authenticated;
grant select, insert, update, delete on public.testimonials to authenticated;
grant select, update, delete on public.caregiver_applications to authenticated;
grant select on public.testimonials to anon;
grant select, delete on public.visitor_analytics to authenticated;
revoke insert on public.care_requests from anon;
revoke insert on public.referrals from anon;
revoke insert on public.newsletter_subscribers from anon;
revoke insert on public.testimonial_submissions from anon;
grant select (id, published, updated_at) on public.site_content to anon;
grant select, insert, update on public.site_content to authenticated;
grant select on public.newsletter_campaigns to authenticated;

-- Replace every policy on these app-owned tables so older permissive policies
-- cannot accidentally keep granting access after this schema is rerun.
do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'care_requests',
        'referrals',
        'newsletter_subscribers',
        'testimonial_submissions',
        'testimonials',
        'caregiver_applications',
        'site_content',
        'newsletter_campaigns',
        'visitor_analytics'
      )
  loop
    execute format(
      'drop policy %I on %I.%I',
      existing_policy.policyname,
      existing_policy.schemaname,
      existing_policy.tablename
    );
  end loop;
end;
$$;

create policy care_requests_admin_access on public.care_requests
  for all to authenticated using (public.is_cedar_admin())
  with check (public.is_cedar_admin());

create policy referrals_admin_access on public.referrals
  for all to authenticated using (public.is_cedar_admin())
  with check (public.is_cedar_admin());

create policy newsletter_subscribers_admin_read on public.newsletter_subscribers
  for select to authenticated using (public.is_cedar_admin());

create policy testimonial_submissions_admin_access on public.testimonial_submissions
  for all to authenticated using (public.is_cedar_admin())
  with check (public.is_cedar_admin());

create policy testimonials_public_read on public.testimonials
  for select to anon, authenticated using (is_published = true or public.is_cedar_admin());
create policy testimonials_admin_write on public.testimonials
  for all to authenticated using (public.is_cedar_admin())
  with check (public.is_cedar_admin());

create policy caregiver_applications_admin_access on public.caregiver_applications
  for all to authenticated using (public.is_cedar_admin())
  with check (public.is_cedar_admin());

create policy site_content_public_read on public.site_content
  for select to anon using (true);
create policy site_content_admin_access on public.site_content
  for all to authenticated using (public.is_cedar_admin())
  with check (public.is_cedar_admin());

create policy newsletter_campaigns_admin_read on public.newsletter_campaigns
  for select to authenticated using (public.is_cedar_admin());

create policy visitor_analytics_admin_read on public.visitor_analytics
  for select to authenticated using (public.is_cedar_admin());
create policy visitor_analytics_admin_delete on public.visitor_analytics
  for delete to authenticated using (public.is_cedar_admin());

insert into public.site_content (id)
values (1)
on conflict (id) do nothing;

-- Images are public to view; only the allowlisted admin may upload or update them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-content',
  'site-content',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists cedar_admin_upload_site_content_images on storage.objects;
create policy cedar_admin_upload_site_content_images on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-content' and public.is_cedar_admin());

drop policy if exists cedar_admin_update_site_content_images on storage.objects;
create policy cedar_admin_update_site_content_images on storage.objects
  for update to authenticated
  using (bucket_id = 'site-content' and public.is_cedar_admin())
  with check (bucket_id = 'site-content' and public.is_cedar_admin());
