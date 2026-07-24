# Supabase Edge Functions

These functions keep Plaid developer secrets out of the browser.

## Plaid Secrets

Do not commit Plaid secrets to git.

For local development, create an ignored file:

```sh
supabase/.env.local
```

with:

```env
PLAID_CLIENT_ID=your-client-id
PLAID_SECRET=your-sandbox-secret
PLAID_ENV=sandbox
```

Serve locally with:

```sh
supabase functions serve --env-file supabase/.env.local
```

For deployed functions, set secrets in Supabase:

```sh
supabase secrets set PLAID_CLIENT_ID=your-client-id
supabase secrets set PLAID_SECRET=your-sandbox-secret
supabase secrets set PLAID_ENV=sandbox
```

Deploy:

```sh
supabase functions deploy plaid-create-link-token
supabase functions deploy plaid-exchange-public-token
```

## Option A Privacy Model

The Plaid `access_token` is used only inside `plaid-exchange-public-token`.
It is not returned to the browser and is not stored in Supabase.

Supabase stores only `financial_connections` metadata/status.
Accounts and transactions returned by the function should be saved by the client
into IndexedDB.
