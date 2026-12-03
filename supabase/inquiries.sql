create table if not exists public.project_inquiries (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 120),
  phone text not null check (char_length(phone) between 1 and 32),
  email text not null check (char_length(email) between 1 and 254),
  purpose text not null check (char_length(purpose) between 1 and 3000)
);

create index if not exists project_inquiries_created_at_idx
  on public.project_inquiries (created_at desc, id desc);

alter table public.project_inquiries enable row level security;
revoke all on public.project_inquiries from public, anon, authenticated;
grant select, insert on public.project_inquiries to service_role;
grant usage on sequence public.project_inquiries_id_seq to service_role;
