-- Britain Asks only. No visitor accounts or request data.
create table public.cms_admins (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.cms_admins enable row level security;
revoke all on public.cms_admins from anon, authenticated;
grant select on public.cms_admins to authenticated;
create policy own_membership on public.cms_admins for select to authenticated using (user_id = (select auth.uid()));

create table public.cms_templates (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80 and slug <> 'council-tax-foi'),
 title text not null check (length(title) between 1 and 150),
 category text not null check (length(category) between 1 and 80),
 summary text not null check (length(summary) <= 500),
 subject text not null check (length(subject) between 1 and 250),
 body text not null check (length(body) between 1 and 30000),
 scope text not null check (length(scope) <= 100),
 credit text not null default '' check (length(credit) <= 200),
 keywords text[] not null default '{}',
 topics text[] not null default '{}',
 lookup_council boolean not null default false,
 status text not null default 'draft' check (status in ('draft','review','approved','archived')),
 anonymised boolean not null default false,
 permission_confirmed boolean not null default false,
 accuracy_confirmed boolean not null default false,
 updated_at timestamptz not null default now(),
 published_at timestamptz,
 published_commit text,
 check (status <> 'approved' or (anonymised and permission_confirmed and accuracy_confirmed)),
 check (cardinality(keywords) <= 30 and cardinality(topics) <= 12)
);
alter table public.cms_templates enable row level security;
revoke all on public.cms_templates from anon, authenticated;
grant select, insert, update on public.cms_templates to authenticated;
create policy cms_admin_select on public.cms_templates for select to authenticated using (
 (select auth.jwt()->>'aal') = 'aal2' and exists (select 1 from public.cms_admins where user_id = (select auth.uid()))
);
create policy cms_admin_insert on public.cms_templates for insert to authenticated with check (
 (select auth.jwt()->>'aal') = 'aal2' and exists (select 1 from public.cms_admins where user_id = (select auth.uid()))
);
create policy cms_admin_update on public.cms_templates for update to authenticated using (
 (select auth.jwt()->>'aal') = 'aal2' and exists (select 1 from public.cms_admins where user_id = (select auth.uid()))
) with check (
 (select auth.jwt()->>'aal') = 'aal2' and exists (select 1 from public.cms_admins where user_id = (select auth.uid()))
);
