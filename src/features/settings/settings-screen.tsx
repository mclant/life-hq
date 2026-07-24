import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type WheelEvent,
} from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useQueryClient } from "@tanstack/react-query";
import {
  Eye,
  EyeOff,
  ImagePlus,
  Minus,
  Pencil,
  Plus,
  Save,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { AppLoading } from "@/components/app-loading";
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
  getLocalUserProfile,
  saveLocalSettings,
  saveLocalUserProfile,
  type LocalUserProfile,
  type ReasoningEffort,
} from "@/lib/local-db";
import { modelOptions, reasoningOptions } from "@/lib/openai-client";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { getUserDisplayName } from "@/lib/user-display";
import { useAuth } from "@/providers/auth-provider";
import type { User } from "@supabase/supabase-js";

type AvatarOffset = {
  x: number;
  y: number;
};

export function SettingsScreen() {
  const auth = useAuth();

  if (!auth.user) return <AppLoading />;

  const userName = getUserDisplayName(auth.user);

  return <SettingsPanel user={auth.user} userName={userName} />;
}

function SettingsPanel({ user, userName }: { user: User; userName: string }) {
  const queryClient = useQueryClient();
  const [profileName, setProfileName] = useState(userName);
  const [savedProfileName, setSavedProfileName] = useState(userName);
  const [isSavingName, setIsSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [localProfile, setLocalProfile] = useState<LocalUserProfile | null>(
    null,
  );
  const [isAvatarOpen, setIsAvatarOpen] = useState(false);
  const [editingAvatarSrc, setEditingAvatarSrc] = useState<string | null>(null);
  const [avatarZoom, setAvatarZoom] = useState(1);
  const [avatarOffset, setAvatarOffset] = useState<AvatarOffset>({
    x: 0,
    y: 0,
  });
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("gpt-5.1");
  const [customModel, setCustomModel] = useState("");
  const [reasoningEffort, setReasoningEffort] =
    useState<ReasoningEffort>("medium");
  const [showKey, setShowKey] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const isProfileNameDirty = profileName.trim() !== savedProfileName.trim();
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

  useEffect(() => {
    getLocalUserProfile(user.id).then(setLocalProfile);
  }, [user.id]);

  function openAvatarEditor() {
    if (!localProfile?.avatarOriginalDataUrl) {
      avatarInputRef.current?.click();
      return;
    }

    setEditingAvatarSrc(localProfile.avatarOriginalDataUrl);
    setAvatarZoom(localProfile.avatarZoom || 1);
    setAvatarOffset({
      x: localProfile.avatarOffsetX ?? 0,
      y: localProfile.avatarOffsetY ?? 0,
    });
    setIsAvatarOpen(true);
  }

  async function handleAvatarFileChange(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    const dataUrl = await readImageFile(file);
    setEditingAvatarSrc(dataUrl);
    setAvatarZoom(1);
    setAvatarOffset({ x: 0, y: 0 });
    setIsAvatarOpen(true);
    event.target.value = "";
  }

  async function handleAvatarSave() {
    if (!editingAvatarSrc) return;

    const croppedAvatar = await createCroppedAvatarDataUrl(
      editingAvatarSrc,
      avatarZoom,
      avatarOffset,
    );
    const nextProfile = await saveLocalUserProfile({
      userId: user.id,
      avatarOriginalDataUrl: editingAvatarSrc,
      avatarDataUrl: croppedAvatar,
      avatarZoom,
      avatarOffsetX: avatarOffset.x,
      avatarOffsetY: avatarOffset.y,
    });

    setLocalProfile(nextProfile);
    queryClient.setQueryData(["local-user-profile", user.id], nextProfile);
    setIsAvatarOpen(false);
    toast.success("Avatar successfully updated");
  }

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
    <section className="mx-auto min-h-screen max-w-4xl px-6 py-10 lg:px-8">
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
              <div className="space-y-2">
                <Label id="profile-avatar-label">Avatar</Label>
                <button
                  type="button"
                  className="group relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  aria-labelledby="profile-avatar-label"
                  onClick={openAvatarEditor}
                >
                  {localProfile?.avatarDataUrl ? (
                    <img
                      src={localProfile.avatarDataUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserRound className="h-9 w-9" aria-hidden="true" />
                  )}
                  <span className="absolute inset-0 grid place-items-center bg-slate-950/0 text-white opacity-0 transition group-hover:bg-slate-950/45 group-hover:opacity-100">
                    <Pencil className="h-5 w-5" aria-hidden="true" />
                  </span>
                </button>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handleAvatarFileChange}
                />
              </div>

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
                  <Input id="profile-email" value={user.email ?? ""} readOnly />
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
                  disabled={
                    isSavingName || !profileName.trim() || !isProfileNameDirty
                  }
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

      <AvatarEditorDialog
        avatarSrc={editingAvatarSrc}
        isOpen={isAvatarOpen}
        offset={avatarOffset}
        zoom={avatarZoom}
        onChooseImage={() => avatarInputRef.current?.click()}
        onClose={() => setIsAvatarOpen(false)}
        onOffsetChange={setAvatarOffset}
        onSave={handleAvatarSave}
        onZoomChange={setAvatarZoom}
      />
    </section>
  );
}

function AvatarEditorDialog({
  avatarSrc,
  isOpen,
  offset,
  zoom,
  onChooseImage,
  onClose,
  onOffsetChange,
  onSave,
  onZoomChange,
}: {
  avatarSrc: string | null;
  isOpen: boolean;
  offset: AvatarOffset;
  zoom: number;
  onChooseImage: () => void;
  onClose: () => void;
  onOffsetChange: (offset: AvatarOffset) => void;
  onSave: () => void;
  onZoomChange: (zoom: number) => void;
}) {
  const [imageAspect, setImageAspect] = useState(1);
  const previewRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startOffset: AvatarOffset;
  } | null>(null);

  useEffect(() => {
    if (!avatarSrc) {
      setImageAspect(1);
      return;
    }

    loadImage(avatarSrc).then((image) => {
      setImageAspect(image.naturalWidth / image.naturalHeight || 1);
    });
  }, [avatarSrc]);

  const setBoundedZoom = (nextZoom: number) => {
    const boundedZoom = Math.min(2.5, Math.max(1, Number(nextZoom.toFixed(2))));

    onZoomChange(boundedZoom);
    onOffsetChange(clampAvatarOffset(offset, boundedZoom, imageAspect));
  };

  const setBoundedOffset = (nextOffset: AvatarOffset) => {
    onOffsetChange(clampAvatarOffset(nextOffset, zoom, imageAspect));
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!avatarSrc || event.button !== 0) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startOffset: offset,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const previewSize = previewRef.current?.clientWidth ?? 1;

    if (!drag || drag.pointerId !== event.pointerId) return;

    setBoundedOffset({
      x: drag.startOffset.x + (event.clientX - drag.startX) / previewSize,
      y: drag.startOffset.y + (event.clientY - drag.startY) / previewSize,
    });
  };

  const stopDragging = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
    }
  };

  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (!avatarSrc) return;

    event.preventDefault();
    setBoundedZoom(zoom - event.deltaY * 0.002);
  };

  const coverWidthRatio = Math.max(imageAspect, 1);
  const coverHeightRatio = Math.max(1 / imageAspect, 1);

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100vh-2rem)] w-[min(calc(100vw-2rem),418px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-slate-200 bg-card p-5 shadow-2xl focus-visible:outline-none sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <Dialog.Title className="text-2xl font-semibold text-foreground">
              Edit avatar
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Close">
                <X className="h-5 w-5" aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>

          <div className="mt-6">
            <div
              ref={previewRef}
              className={cn(
                "relative mx-auto aspect-square w-full overflow-hidden rounded-lg bg-muted",
                avatarSrc ? "cursor-grab touch-none active:cursor-grabbing" : "",
              )}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={stopDragging}
              onPointerCancel={stopDragging}
              onWheel={handleWheel}
            >
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt=""
                  className="absolute max-w-none select-none"
                  draggable={false}
                  style={{
                    height: `${coverHeightRatio * 100}%`,
                    left: `calc(50% + ${offset.x * 100}%)`,
                    top: `calc(50% + ${offset.y * 100}%)`,
                    transform: `translate(-50%, -50%) scale(${zoom})`,
                    width: `${coverWidthRatio * 100}%`,
                  }}
                />
              ) : (
                <div className="grid h-full w-full place-items-center text-muted-foreground">
                  <UserRound className="h-24 w-24" aria-hidden="true" />
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-slate-950/15" />
              <div className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.34)]" />
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="absolute right-4 top-4 rounded-full bg-slate-950/70 text-white shadow-sm hover:bg-slate-950/80 hover:text-white"
                aria-label="Choose a different photo"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={onChooseImage}
              >
                <ImagePlus className="h-5 w-5" aria-hidden="true" />
              </Button>
            </div>

            <div className="mx-auto mt-5 flex items-center gap-3">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Zoom out"
                onClick={() => setBoundedZoom(zoom - 0.1)}
                disabled={zoom <= 1}
              >
                <Minus className="h-5 w-5" aria-hidden="true" />
              </Button>
              <input
                aria-label="Avatar zoom"
                type="range"
                min="1"
                max="2.5"
                step="0.05"
                value={zoom}
                onChange={(event) => setBoundedZoom(Number(event.target.value))}
                className={cn(
                  "h-2 flex-1 cursor-pointer appearance-none rounded-full bg-slate-200 accent-primary",
                  "[&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-slate-300 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-sm",
                )}
              />
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="rounded-full"
                aria-label="Zoom in"
                onClick={() => setBoundedZoom(zoom + 0.1)}
                disabled={zoom >= 2.5}
              >
                <Plus className="h-5 w-5" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" onClick={onSave} disabled={!avatarSrc}>
              Save
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function readImageFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load avatar image."));
    image.src = src;
  });
}

async function createCroppedAvatarDataUrl(
  src: string,
  zoom: number,
  offset: AvatarOffset,
) {
  const image = await loadImage(src);
  const canvas = document.createElement("canvas");
  const size = 512;
  const baseScale = Math.max(1 / image.naturalWidth, 1 / image.naturalHeight);
  const totalScale = baseScale * zoom;
  const sourceSize = 1 / totalScale;
  const sourceX = Math.min(
    image.naturalWidth - sourceSize,
    Math.max(0, (image.naturalWidth - sourceSize) / 2 - offset.x / totalScale),
  );
  const sourceY = Math.min(
    image.naturalHeight - sourceSize,
    Math.max(0, (image.naturalHeight - sourceSize) / 2 - offset.y / totalScale),
  );
  const context = canvas.getContext("2d");

  if (!context) throw new Error("Could not create avatar preview.");

  canvas.width = size;
  canvas.height = size;

  context.save();
  context.beginPath();
  context.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  context.clip();
  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceSize,
    sourceSize,
    0,
    0,
    size,
    size,
  );
  context.restore();

  return canvas.toDataURL("image/png");
}

function clampAvatarOffset(
  offset: AvatarOffset,
  zoom: number,
  imageAspect: number,
) {
  const coverWidthRatio = Math.max(imageAspect, 1);
  const coverHeightRatio = Math.max(1 / imageAspect, 1);
  const maxX = Math.max(0, (coverWidthRatio * zoom - 1) / 2);
  const maxY = Math.max(0, (coverHeightRatio * zoom - 1) / 2);

  return {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  };
}

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
