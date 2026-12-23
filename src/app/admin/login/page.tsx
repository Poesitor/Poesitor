import { Suspense } from "react";

const ERRORS: Record<string, string> = {
  expired: "That sign-in took too long or didn't start here. Try again.",
  "not-allowed": "That GitHub account isn't allowed into this admin.",
  "not-configured": "GitHub sign-in isn't configured yet. See docs/setup.md.",
  github: "GitHub didn't answer as expected. Try again in a minute.",
};

async function ErrorMessage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="admin-alert admin-alert-error">
      {ERRORS[error] ?? "Sign-in failed. Try again."}
    </p>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main id="main" className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-5 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Poesitor admin</h1>
      <Suspense fallback={null}>
        <ErrorMessage searchParams={searchParams as Promise<{ error?: string }>} />
      </Suspense>
      {/* A full page load on purpose: this route handler redirects to GitHub. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/api/auth/github" className="admin-button admin-button-primary justify-center">
        Sign in with GitHub
      </a>
      {process.env.NODE_ENV === "development" && (
        <form action="/api/auth/dev" method="post">
          <button type="submit" className="admin-button w-full justify-center">
            Sign in locally (development only)
          </button>
        </form>
      )}
    </main>
  );
}
