import {
  AuthError,
  PlaidError,
  corsHeaders,
  insertFinancialConnection,
  jsonResponse,
  plaidRequest,
  requireUser,
} from "../_shared/plaid.ts";

type PlaidAccount = {
  account_id: string;
  balances: {
    available: number | null;
    current: number | null;
    iso_currency_code: string | null;
  };
  mask: string | null;
  name: string;
  official_name: string | null;
  subtype: string | null;
  type: string;
};

type PlaidTransaction = {
  account_id: string;
  amount: number;
  authorized_date: string | null;
  category: string[] | null;
  date: string;
  iso_currency_code: string | null;
  merchant_name: string | null;
  name: string;
  pending: boolean;
  personal_finance_category: {
    primary: string;
    detailed: string;
  } | null;
  transaction_id: string;
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  try {
    const authorization = request.headers.get("Authorization");
    const user = await requireUser(request);
    const body = (await request.json()) as {
      public_token?: string;
      institution?: {
        institution_id?: string;
        name?: string;
      };
    };

    if (!authorization || !body.public_token) {
      return jsonResponse({ error: "Missing Plaid public_token." }, 400);
    }

    const exchange = await plaidRequest<{
      access_token: string;
      item_id: string;
      request_id: string;
    }>("/item/public_token/exchange", {
      public_token: body.public_token,
    });

    const accountsResponse = await plaidRequest<{
      accounts: PlaidAccount[];
      item: { item_id: string };
      request_id: string;
    }>("/accounts/get", {
      access_token: exchange.access_token,
    });

    const endDate = formatDate(new Date());
    const startDate = formatDate(daysAgo(90));
    const transactionResult = await fetchTransactions({
      accessToken: exchange.access_token,
      startDate,
      endDate,
    });

    const connection = await insertFinancialConnection({
      authorization,
      userId: user.id,
      itemId: exchange.item_id,
      institution: body.institution,
      accountCount: accountsResponse.accounts.length,
      startDate,
      endDate,
    });

    return jsonResponse({
      connection,
      accounts: accountsResponse.accounts.map(normalizeAccount),
      transactions: transactionResult.transactions.map(normalizeTransaction),
      date_range: {
        start_date: startDate,
        end_date: endDate,
      },
      warning: transactionResult.warning,
      request_id: exchange.request_id,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return jsonResponse({ error: error.message }, 401);
    }

    if (error instanceof PlaidError) {
      return jsonResponse(
        { error: error.message, plaid_error: error.payload },
        error.status,
      );
    }

    return jsonResponse(
      { error: error instanceof Error ? error.message : "Unknown error." },
      500,
    );
  }
});

async function fetchTransactions({
  accessToken,
  startDate,
  endDate,
}: {
  accessToken: string;
  startDate: string;
  endDate: string;
}): Promise<{ transactions: PlaidTransaction[]; warning?: string }> {
  const transactions: PlaidTransaction[] = [];
  let totalTransactions = 0;

  try {
    do {
      const response = await plaidRequest<{
        transactions: PlaidTransaction[];
        total_transactions: number;
        request_id: string;
      }>("/transactions/get", {
        access_token: accessToken,
        start_date: startDate,
        end_date: endDate,
        options: {
          count: 500,
          offset: transactions.length,
        },
      });

      transactions.push(...response.transactions);
      totalTransactions = response.total_transactions;
    } while (transactions.length < totalTransactions);

    return { transactions };
  } catch (error) {
    if (error instanceof PlaidError && isProductNotReady(error.payload)) {
      return {
        transactions: [],
        warning:
          "Plaid connected the account, but transactions are not ready yet. Reconnect or refresh after Plaid finishes preparing transaction data.",
      };
    }

    throw error;
  }
}

function normalizeAccount(account: PlaidAccount) {
  return {
    source_account_id: account.account_id,
    source: "bank",
    institution_name: null,
    account_name: account.name,
    official_name: account.official_name,
    account_type: account.type,
    account_subtype: account.subtype,
    mask: account.mask,
    balances: account.balances,
    is_included_in_spending: account.type !== "investment",
  };
}

function normalizeTransaction(transaction: PlaidTransaction) {
  return {
    source_transaction_id: transaction.transaction_id,
    source_account_id: transaction.account_id,
    source: "bank",
    date: transaction.date,
    authorized_date: transaction.authorized_date,
    description: transaction.name,
    merchant_name: transaction.merchant_name,
    amount: transaction.amount,
    pending: transaction.pending,
    iso_currency_code: transaction.iso_currency_code,
    plaid_category: transaction.category,
    personal_finance_category: transaction.personal_finance_category,
  };
}

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function formatDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function isProductNotReady(payload: unknown) {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "error_code" in payload &&
    payload.error_code === "PRODUCT_NOT_READY"
  );
}
