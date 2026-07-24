export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type SupabaseUser = {
  id: string;
  email?: string;
};

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

export function requireEnv(name: string) {
  const value = Deno.env.get(name);

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export function getPlaidBaseUrl() {
  const env = Deno.env.get("PLAID_ENV") ?? "sandbox";

  if (!["sandbox", "development", "production"].includes(env)) {
    throw new Error(`Unsupported PLAID_ENV: ${env}`);
  }

  return `https://${env}.plaid.com`;
}

export async function requireUser(request: Request) {
  const authorization = request.headers.get("Authorization");

  if (!authorization) {
    throw new AuthError("Missing Authorization header.");
  }

  const supabaseUrl = requireEnv("SUPABASE_URL");
  const supabaseAnonKey = requireEnv("SUPABASE_ANON_KEY");
  const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: supabaseAnonKey,
      Authorization: authorization,
    },
  });

  if (!response.ok) {
    throw new AuthError("Invalid Supabase session.");
  }

  return (await response.json()) as SupabaseUser;
}

export async function plaidRequest<T>(
  path: string,
  body: Record<string, unknown>,
) {
  const response = await fetch(`${getPlaidBaseUrl()}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: requireEnv("PLAID_CLIENT_ID"),
      secret: requireEnv("PLAID_SECRET"),
      ...body,
    }),
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new PlaidError(payload.error_message ?? "Plaid request failed.", {
      status: response.status,
      payload,
    });
  }

  return payload as T;
}

export async function insertFinancialConnection({
  authorization,
  userId,
  itemId,
  institution,
  accountCount,
  startDate,
  endDate,
}: {
  authorization: string;
  userId: string;
  itemId: string;
  institution?: {
    institution_id?: string;
    name?: string;
  };
  accountCount: number;
  startDate: string;
  endDate: string;
}) {
  const supabaseUrl = requireEnv("SUPABASE_URL");
  const supabaseAnonKey = requireEnv("SUPABASE_ANON_KEY");
  const response = await fetch(`${supabaseUrl}/rest/v1/financial_connections`, {
    method: "POST",
    headers: {
      apikey: supabaseAnonKey,
      Authorization: authorization,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify({
      user_id: userId,
      provider: "plaid",
      provider_item_id: itemId,
      institution_name: institution?.name ?? null,
      institution_id: institution?.institution_id ?? null,
      status: "active",
      sync_mode: "local_device_sync",
      capabilities: ["transactions"],
      metadata: {
        account_count: accountCount,
        initial_transaction_start: startDate,
        initial_transaction_end: endDate,
      },
      last_synced_at: new Date().toISOString(),
    }),
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(
      payload.message ?? "Could not save financial connection metadata.",
    );
  }

  return Array.isArray(payload) ? payload[0] : payload;
}

export class AuthError extends Error {}

export class PlaidError extends Error {
  status: number;
  payload: unknown;

  constructor(message: string, options: { status: number; payload: unknown }) {
    super(message);
    this.status = options.status;
    this.payload = options.payload;
  }
}
