import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { startSession } from "@/lib/auth";

// Step 2 of GitHub sign-in: check the state, swap the code for a token, ask
// GitHub who this is, and start a session only for the admin's account id.

function sameValue(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function backToLogin(request: Request, error: string) {
  return Response.redirect(new URL(`/admin/login?error=${error}`, request.url), 302);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const jar = await cookies();
  const expectedState = jar.get("oauth_state")?.value;
  jar.delete({ name: "oauth_state", path: "/api/auth/github" });

  if (!code || !state || !expectedState || !sameValue(state, expectedState)) {
    return backToLogin(request, "expired");
  }

  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const adminId = process.env.ADMIN_GITHUB_ID;
  if (!clientId || !clientSecret || !adminId) return backToLogin(request, "not-configured");

  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: new URL("/api/auth/github/callback", request.url).toString(),
      }),
    });
    const { access_token: accessToken } = (await tokenResponse.json()) as { access_token?: string };
    if (!accessToken) return backToLogin(request, "github");

    const userResponse = await fetch("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/vnd.github+json" },
    });
    if (!userResponse.ok) return backToLogin(request, "github");
    const user = (await userResponse.json()) as { id?: number; login?: string };

    if (String(user.id) !== adminId) return backToLogin(request, "not-allowed");

    await startSession({ githubId: adminId, login: user.login ?? "" });
    return Response.redirect(new URL("/admin", request.url), 302);
  } catch {
    return backToLogin(request, "github");
  }
}
