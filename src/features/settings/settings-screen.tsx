import { FormEvent, useEffect, useState } from "react";
import { Navigate } from "@tanstack/react-router";
import { Eye, EyeOff, Save } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getLocalSettings,
  saveLocalSettings,
  type ReasoningEffort,
} from "@/lib/local-db";
import { modelOptions, reasoningOptions } from "@/lib/openai-client";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useAuth } from "@/providers/auth-provider";
import type { User } from "@supabase/supabase-js";

export function SettingsScreen() {
  const auth = useAuth();
  const { signOut } = auth;

  if (auth.isLoading) return <AppLoading />;
  if (!auth.user || !isSupabaseConfigured) return <Navigate to="/auth" />;

  const userName = getUserDisplayName(auth.user);

  return (
    <AppShell
      userEmail={auth.user.email}
      userName={userName}
      onSignOut={signOut}
    >
      <SettingsPanel user={auth.user} userName={userName} />
    </AppShell>
  );
}

function SettingsPanel({ user, userName }: { user: User; userName: string }) {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("gpt-5.1");
  const [customModel, setCustomModel] = useState("");
  const [reasoningEffort, setReasoningEffort] =
    useState<ReasoningEffort>("medium");
  const [showKey, setShowKey] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    getLocalSettings(user.id).then((settings) => {
      setApiKey(settings.openAiApiKey);
      setModel(settings.model);
      setReasoningEffort(settings.reasoningEffort);
      if (!modelOptions.some((option) => option.value === settings.model)) {
        setCustomModel(settings.model);
      }
    });
  }, [user.id]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);

    await saveLocalSettings({
      userId: user.id,
      openAiApiKey: apiKey.trim(),
      model: customModel.trim() || model,
      reasoningEffort,
    });

    setSavedAt(
      new Date().toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      }),
    );
    setIsSaving(false);
  }

  return (
    <section className="mx-auto min-h-[calc(100vh-5rem)] max-w-4xl px-6 py-10 lg:px-8">
      <div>
        <p className="text-sm font-semibold text-primary">Settings</p>
        <h1 className="mt-2 text-3xl font-semibold text-foreground">
          {userName}
        </h1>
      </div>

      <div className="mt-8 grid gap-6">
        <Card className="rounded-lg">
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={userName} readOnly />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={user.email ?? ""} readOnly />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-lg">
          <CardHeader>
            <CardTitle>OpenAI</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="openai-key">API key</Label>
                <div className="flex gap-2">
                  <Input
                    id="openai-key"
                    type={showKey ? "text" : "password"}
                    value={apiKey}
                    onChange={(event) => setApiKey(event.target.value)}
                    placeholder="sk-..."
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setShowKey((value) => !value)}
                    aria-label={showKey ? "Hide API key" : "Show API key"}
                  >
                    {showKey ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
                <p className="text-xs leading-5 text-muted-foreground">
                  Stored in this browser's IndexedDB. It is used directly from
                  this device when chatting.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="model">Model</Label>
                  <select
                    id="model"
                    value={model}
                    onChange={(event) => {
                      setModel(event.target.value);
                      setCustomModel("");
                    }}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-medium ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    {modelOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reasoning">Reasoning</Label>
                  <select
                    id="reasoning"
                    value={reasoningEffort}
                    onChange={(event) =>
                      setReasoningEffort(event.target.value as ReasoningEffort)
                    }
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-medium ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    {reasoningOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="custom-model">Custom model</Label>
                <Input
                  id="custom-model"
                  value={customModel}
                  onChange={(event) => setCustomModel(event.target.value)}
                  placeholder="Use a model id that is not listed above"
                />
              </div>

              <div className="flex items-center gap-3">
                <Button disabled={isSaving}>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {isSaving ? "Saving..." : "Save settings"}
                </Button>
                {savedAt ? (
                  <p className="text-sm font-medium text-muted-foreground">
                    Saved at {savedAt}
                  </p>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

function getUserDisplayName(user: User) {
  const metadataName =
    typeof user.user_metadata.full_name === "string"
      ? user.user_metadata.full_name
      : typeof user.user_metadata.name === "string"
        ? user.user_metadata.name
        : undefined;

  if (metadataName?.trim()) return metadataName.trim();
  return user.email || "You";
}

function AppLoading() {
  return (
    <main className="grid min-h-screen place-items-center bg-background">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </main>
  );
}
