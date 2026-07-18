import { FormEvent, useState } from "react"
import { ArrowRight, LockKeyhole, Mail, Sparkles } from "lucide-react"
import { Navigate } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { isSupabaseConfigured, supabase } from "@/lib/supabase"
import { useAuth } from "@/providers/auth-provider"

export function AuthScreen() {
  const { user, isLoading } = useAuth()

  if (isLoading) return <AuthLoading />
  if (user) return <Navigate to="/" />

  return <AuthExperience />
}

function AuthExperience() {
  const [mode, setMode] = useState<"signup" | "signin">("signup")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setMessage(null)

    if (!supabase) {
      setError("Add your Supabase URL and anon key before using auth.")
      return
    }

    setIsSubmitting(true)

    const response =
      mode === "signup"
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password })

    setIsSubmitting(false)

    if (response.error) {
      setError(response.error.message)
      return
    }

    if (mode === "signup" && !response.data.session) {
      setMessage("Check your email to confirm your account, then sign in.")
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-background">
      <div className="ribbon-field" aria-hidden="true" />
      <section className="relative mx-auto grid min-h-screen w-full max-w-6xl grid-cols-1 items-center gap-12 px-6 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
        <div className="max-w-3xl pt-16 lg:pt-0">
          <div className="mb-10 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-soft">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Life HQ
              </p>
              <p className="text-xs font-medium text-muted-foreground">
                AI roles for real life
              </p>
            </div>
          </div>

          <p className="mb-6 text-sm font-semibold text-foreground">
            Start with your Chief of Staff.
          </p>
          <h1 className="max-w-4xl text-5xl font-semibold leading-[1.04] text-foreground md:text-6xl">
            Build the team that keeps your life moving.
          </h1>
          <p className="mt-6 max-w-2xl text-xl leading-8 text-muted-foreground">
            Create focused roles for money, health, projects, travel, career,
            relationships, and the custom domains only you would think to hire
            for.
          </p>
        </div>

        <Card className="relative z-10 border-white/70 bg-white/88 shadow-soft backdrop-blur">
          <CardHeader>
            <CardTitle>
              {mode === "signup" ? "Create your account" : "Welcome back"}
            </CardTitle>
            <CardDescription>
              Use email and password to start building your team.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!isSupabaseConfigured ? <SupabaseSetupNotice /> : null}
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="pl-10"
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    autoComplete={
                      mode === "signup" ? "new-password" : "current-password"
                    }
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="pl-10"
                    minLength={6}
                    required
                  />
                </div>
              </div>

              {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
              {message ? (
                <p className="rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-sm font-medium text-primary">
                  {message}
                </p>
              ) : null}

              <Button className="w-full" size="lg" disabled={isSubmitting}>
                {isSubmitting
                  ? "Working..."
                  : mode === "signup"
                    ? "Get started"
                    : "Sign in"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </form>

            <div className="mt-5 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <span>
                {mode === "signup"
                  ? "Already have an account?"
                  : "Need an account?"}
              </span>
              <button
                type="button"
                className="font-semibold text-primary hover:underline"
                onClick={() =>
                  setMode((current) =>
                    current === "signup" ? "signin" : "signup",
                  )
                }
              >
                {mode === "signup" ? "Sign in" : "Create one"}
              </button>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  )
}

function SupabaseSetupNotice() {
  return (
    <div className="mb-5 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
      Add your Supabase values to <code>.env.local</code> before auth will work.
      The UI is ready; it just needs the project URL and anon key.
    </div>
  )
}

function AuthLoading() {
  return (
    <main className="grid min-h-screen place-items-center bg-background">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </main>
  )
}
