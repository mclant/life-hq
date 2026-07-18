import { Link } from "@tanstack/react-router";
import { LogOut, Settings, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

export function AppShell({
  children,
  userEmail,
  userName,
  onSignOut,
}: {
  children: ReactNode;
  userEmail?: string;
  userName: string;
  onSignOut: () => Promise<void>;
}) {
  return (
    <main className="min-h-screen overflow-hidden bg-white">
      <header className="relative z-10 border-b border-slate-200/70 bg-white/95">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Life HQ</p>
              <p className="hidden text-xs font-medium text-muted-foreground sm:block">
                {userEmail}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/settings">
                <Settings className="h-4 w-4" aria-hidden="true" />
                <span className="max-w-32 truncate sm:max-w-48">
                  {userName}
                </span>
              </Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={onSignOut}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>
      <div className="relative z-10">{children}</div>
    </main>
  );
}
