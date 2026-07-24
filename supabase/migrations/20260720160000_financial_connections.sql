create table public.financial_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  provider_item_id text,
  institution_name text,
  institution_id text,
  status text not null default 'pending'
    check (status in ('pending', 'active', 'error', 'disconnected')),
  sync_mode text not null default 'local_device_sync'
    check (sync_mode in ('local_device_sync', 'cloud_connection_sync')),
  capabilities jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  last_synced_at timestamptz,
  disconnected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.financial_connections is
  'Stores bank connection status and provider metadata only. No access tokens, transactions, account records, merchant names, or spending totals should be stored here.';

comment on column public.financial_connections.provider_item_id is
  'Opaque provider item identifier only. Do not store access tokens or transaction data in this column.';

create index financial_connections_user_status_idx
  on public.financial_connections(user_id, status);

create trigger financial_connections_set_updated_at
  before update on public.financial_connections
  for each row execute function public.set_updated_at();

alter table public.financial_connections enable row level security;

create policy "Users can read their financial connection status"
  on public.financial_connections for select
  using (auth.uid() = user_id);

create policy "Users can create their financial connection status"
  on public.financial_connections for insert
  with check (auth.uid() = user_id);

create policy "Users can update their financial connection status"
  on public.financial_connections for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their financial connection status"
  on public.financial_connections for delete
  using (auth.uid() = user_id);
