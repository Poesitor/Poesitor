import { jwtVerify, SignJWT } from "jose";

// The admin session: a signed token in an httpOnly cookie. Pure functions, so
// they can be tested without a request. auth.ts reads and writes the cookie.

export const SESSION_COOKIE = "poesitor_session";
export const SESSION_DAYS = 30;

export type Admin = { githubId: string; login: string };

function key(secret: string | undefined): Uint8Array {
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set to at least 32 random characters.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(admin: Admin, secret: string | undefined, now = new Date()): Promise<string> {
  const issuedAt = Math.floor(now.getTime() / 1000);
  return new SignJWT({ login: admin.login })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(admin.githubId)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + SESSION_DAYS * 24 * 60 * 60)
    .sign(key(secret));
}

/**
 * The admin in a session token, or null if the token is missing, forged,
 * expired, or belongs to anyone but the configured admin. Checking the id on
 * every request means changing ADMIN_GITHUB_ID locks out old sessions too.
 */
export async function readSessionToken(
  token: string | undefined,
  secret: string | undefined,
  adminGithubId: string | undefined,
): Promise<Admin | null> {
  if (!token || !adminGithubId) return null;
  try {
    const { payload } = await jwtVerify(token, key(secret), { algorithms: ["HS256"] });
    if (payload.sub !== adminGithubId) return null;
    return { githubId: payload.sub, login: typeof payload.login === "string" ? payload.login : "" };
  } catch {
    return null;
  }
}
