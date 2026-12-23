import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";

// Step 1 of GitHub sign-in: send the browser to GitHub with a random state
// value, kept in a short-lived cookie so the callback can check that the
// sign-in really started here.

export async function GET(request: Request) {
  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId) {
    return new Response("GitHub sign-in isn't configured: set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.", {
      status: 503,
    });
  }

  const state = randomBytes(24).toString("base64url");
  (await cookies()).set("oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/github",
    maxAge: 10 * 60,
  });

  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", new URL("/api/auth/github/callback", request.url).toString());
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("allow_signup", "false");
  return Response.redirect(authorize, 302);
}
