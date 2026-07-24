import {
  AuthError,
  PlaidError,
  corsHeaders,
  jsonResponse,
  plaidRequest,
  requireUser,
} from "../_shared/plaid.ts";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  try {
    const user = await requireUser(request);
    const response = await plaidRequest<{
      link_token: string;
      expiration: string;
      request_id: string;
    }>("/link/token/create", {
      client_name: "Life HQ",
      language: "en",
      country_codes: ["US"],
      products: ["transactions"],
      user: {
        client_user_id: user.id,
      },
    });

    return jsonResponse({
      link_token: response.link_token,
      expiration: response.expiration,
      request_id: response.request_id,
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
