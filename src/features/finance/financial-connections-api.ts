import { supabase } from "@/lib/supabase";
import type { FinancialConnection } from "@/types/database";

type PlaidInstitution = {
  institution_id?: string;
  name?: string;
};

type PlaidLinkMetadata = {
  institution?: PlaidInstitution | null;
};

type PlaidHandler = {
  open: () => void;
  exit: () => void;
  destroy: () => void;
};

type PlaidWindow = Window & {
  Plaid?: {
    create: (config: {
      token: string;
      onSuccess: (publicToken: string, metadata: PlaidLinkMetadata) => void;
      onExit?: (error: unknown, metadata: PlaidLinkMetadata) => void;
    }) => PlaidHandler;
  };
};

export type PlaidExchangeResult = {
  connection: FinancialConnection;
  accounts: Array<{
    source_account_id: string;
    source: "bank";
    institution_name: string | null;
    account_name: string;
    official_name: string | null;
    account_type: string;
    account_subtype: string | null;
    mask: string | null;
    is_included_in_spending: boolean;
  }>;
  transactions: Array<{
    source_transaction_id: string;
    source_account_id: string;
    source: "bank";
    date: string;
    authorized_date: string | null;
    description: string;
    merchant_name: string | null;
    amount: number;
    pending: boolean;
    iso_currency_code: string | null;
    plaid_category: string[] | null;
    personal_finance_category: {
      primary: string;
      detailed: string;
    } | null;
  }>;
  date_range: {
    start_date: string;
    end_date: string;
  };
  warning?: string;
};

export async function listFinancialConnections(userId: string) {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("financial_connections")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    if (
      error.code === "42P01" ||
      error.message.toLowerCase().includes("financial_connections")
    ) {
      return [];
    }

    throw error;
  }

  return (data ?? []) as FinancialConnection[];
}

export function hasActiveBankConnection(connections: FinancialConnection[]) {
  return connections.some(
    (connection) =>
      connection.status === "active" && connection.provider !== "csv",
  );
}

export async function openPlaidLink({
  onSuccess,
  onExit,
}: {
  onSuccess: (
    publicToken: string,
    metadata: PlaidLinkMetadata,
  ) => Promise<void> | void;
  onExit?: (error: unknown, metadata: PlaidLinkMetadata) => void;
}) {
  if (!supabase) throw new Error("Supabase is not configured.");

  const [{ link_token }] = await Promise.all([
    createPlaidLinkToken(),
    loadPlaidScript(),
  ]);
  const plaid = (window as PlaidWindow).Plaid;

  if (!plaid) {
    throw new Error("Plaid Link did not load.");
  }

  return new Promise<void>((resolve, reject) => {
    const handler = plaid.create({
      token: link_token,
      onSuccess: (publicToken, metadata) => {
        Promise.resolve(onSuccess(publicToken, metadata))
          .then(() => resolve())
          .catch((error) => reject(error))
          .finally(() => handler.destroy());
      },
      onExit: (error, metadata) => {
        onExit?.(error, metadata);
        handler.destroy();
        resolve();
      },
    });

    handler.open();
  });
}

export async function exchangePlaidPublicToken({
  publicToken,
  institution,
}: {
  publicToken: string;
  institution?: PlaidInstitution | null;
}) {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data, error } = await supabase.functions.invoke<PlaidExchangeResult>(
    "plaid-exchange-public-token",
    {
      body: {
        public_token: publicToken,
        institution,
      },
    },
  );

  if (error) throw error;
  if (!data) throw new Error("Plaid exchange returned no data.");

  return data;
}

async function createPlaidLinkToken() {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data, error } = await supabase.functions.invoke<{
    link_token: string;
  }>("plaid-create-link-token", {
    body: {},
  });

  if (error) throw error;
  if (!data?.link_token) throw new Error("Plaid Link token was not returned.");

  return data;
}

function loadPlaidScript() {
  const plaidWindow = window as PlaidWindow;
  if (plaidWindow.Plaid) return Promise.resolve();

  return new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://cdn.plaid.com/link/v2/stable/link-initialize.js"]',
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(), { once: true });
      existingScript.addEventListener(
        "error",
        () => reject(new Error("Could not load Plaid Link.")),
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.src = "https://cdn.plaid.com/link/v2/stable/link-initialize.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Plaid Link."));
    document.head.appendChild(script);
  });
}
