import type { LocalSettings, ReasoningEffort } from "@/lib/local-db";

type OpenAiResponse = {
  output_text?: string;
  output?: Array<{
    content?: Array<{
      text?: string;
      type?: string;
    }>;
  }>;
  error?: {
    code?: string;
    message?: string;
    type?: string;
  };
};

export const modelOptions = [
  { label: "GPT-5.1", value: "gpt-5.1" },
  { label: "GPT-5", value: "gpt-5" },
  { label: "GPT-5 mini", value: "gpt-5-mini" },
  { label: "GPT-4.1", value: "gpt-4.1" },
  { label: "GPT-4.1 mini", value: "gpt-4.1-mini" },
];

export const reasoningOptions: Array<{
  label: string;
  value: ReasoningEffort;
}> = [
  { label: "Instant", value: "none" },
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" },
];

function supportsReasoning(model: string) {
  const normalized = model.trim().toLowerCase();
  return normalized.startsWith("gpt-5") || normalized.startsWith("o");
}

export async function createOpenAiResponse({
  settings,
  instructions,
  input,
}: {
  settings: LocalSettings;
  instructions: string;
  input: string;
}) {
  if (!settings.openAiApiKey.trim()) {
    throw new Error("Add your OpenAI API key in settings before chatting.");
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${settings.openAiApiKey.trim()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: settings.model.trim() || "gpt-5.1",
      instructions,
      input,
      store: false,
      ...(settings.reasoningEffort === "none" ||
      !supportsReasoning(settings.model)
        ? {}
        : { reasoning: { effort: settings.reasoningEffort } }),
    }),
  });

  const data = (await response.json()) as OpenAiResponse;

  if (!response.ok) {
    throw new Error(formatOpenAiError(data));
  }

  const text =
    data.output_text ??
    data.output
      ?.flatMap((item) => item.content ?? [])
      .map((content) => content.text)
      .filter(Boolean)
      .join("\n");

  if (!text) {
    throw new Error("OpenAI returned an empty response.");
  }

  return text;
}

function formatOpenAiError(data: OpenAiResponse) {
  const message = data.error?.message ?? "OpenAI returned an error.";
  const code = data.error?.code?.toLowerCase() ?? "";
  const type = data.error?.type?.toLowerCase() ?? "";
  const normalized = message.toLowerCase();
  const isQuotaError =
    code.includes("quota") ||
    type.includes("quota") ||
    normalized.includes("exceeded your current quota");

  if (isQuotaError) {
    return "Your OpenAI API key is out of quota or billing is not active. Check your OpenAI plan and billing details, then try again.";
  }

  return message;
}
