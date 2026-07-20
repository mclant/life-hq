import { FormEvent, useEffect, useState } from "react";
import { Navigate } from "@tanstack/react-router";
import { Eye, EyeOff, Save } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getLocalSettings,
  saveLocalSettings,
  type ReasoningEffort,
} from "@/lib/local-db";
import { modelOptions, reasoningOptions } from "@/lib/openai-client";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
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
  const [profileName, setProfileName] = useState(userName);
  const [savedProfileName, setSavedProfileName] = useState(userName);
  const [isSavingName, setIsSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("gpt-5.1");
  const [customModel, setCustomModel] = useState("");
  const [reasoningEffort, setReasoningEffort] =
    useState<ReasoningEffort>("medium");
  const [showKey, setShowKey] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const isProfileNameDirty =
    profileName.trim() !== savedProfileName.trim();
  const showProfileSave = isProfileNameDirty || isSavingName;

  useEffect(() => {
    setProfileName(userName);
    setSavedProfileName(userName);
  }, [userName]);

  useEffect(() => {
    getLocalSettings(user.id).then((settings) => {
      const hasListedModel = modelOptions.some(
        (option) => option.value === settings.model,
      );

      setApiKey(settings.openAiApiKey);
      setModel(
        hasListedModel
          ? settings.model
          : (modelOptions[0]?.value ?? settings.model),
      );
      setReasoningEffort(settings.reasoningEffort);
      if (!hasListedModel) {
        setCustomModel(settings.model);
      }
    });
  }, [user.id]);

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;

    const nextName = profileName.trim();
    if (!nextName) return;

    setIsSavingName(true);
    setNameError(null);

    const { error } = await supabase.auth.updateUser({
      data: {
        full_name: nextName,
        name: nextName,
      },
    });

    setIsSavingName(false);

    if (error) {
      setNameError(error.message);
      return;
    }

    setProfileName(nextName);
    setSavedProfileName(nextName);
    toast.success("Name successfully updated");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);

    try {
      await Promise.all([
        saveLocalSettings({
          userId: user.id,
          openAiApiKey: apiKey.trim(),
          model: customModel.trim() || model,
          reasoningEffort,
        }),
        wait(1000),
      ]);

      setSavedAt(
        new Date().toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        }),
      );
    } finally {
      setIsSaving(false);
    }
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
          <CardContent>
            <form className="space-y-4" onSubmit={handleProfileSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="profile-name">Name</Label>
                  <Input
                    id="profile-name"
                    value={profileName}
                    onChange={(event) => setProfileName(event.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profile-email">Email</Label>
                  <Input
                    id="profile-email"
                    value={user.email ?? ""}
                    readOnly
                  />
                </div>
              </div>
              {nameError ? (
                <p className="text-sm font-medium text-destructive">
                  {nameError}
                </p>
              ) : null}
              <div
                className={
                  showProfileSave
                    ? "max-h-14 translate-y-0 overflow-hidden opacity-100 transition-all duration-200 ease-out"
                    : "pointer-events-none max-h-0 -translate-y-1 overflow-hidden opacity-0 transition-all duration-200 ease-out"
                }
              >
                <Button
                  type="submit"
                  variant="outline"
                  disabled={isSavingName || !profileName.trim() || !isProfileNameDirty}
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {isSavingName ? "Saving..." : "Save profile"}
                </Button>
              </div>
            </form>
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
                  <Select
                    value={model}
                    onValueChange={(value) => {
                      setModel(value);
                      setCustomModel("");
                    }}
                  >
                    <SelectTrigger id="model">
                      <SelectValue placeholder="Choose a model" />
                    </SelectTrigger>
                    <SelectContent>
                      {modelOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reasoning">Reasoning</Label>
                  <Select
                    value={reasoningEffort}
                    onValueChange={(value) =>
                      setReasoningEffort(value as ReasoningEffort)
                    }
                  >
                    <SelectTrigger id="reasoning">
                      <SelectValue placeholder="Choose reasoning" />
                    </SelectTrigger>
                    <SelectContent>
                      {reasoningOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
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
