import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { type Admin, createSessionToken, readSessionToken, SESSION_COOKIE, SESSION_DAYS } from "./session";

/** The signed-in admin, or null. Reads the request's cookies, so it only runs at request time. */
export async function getAdmin(): Promise<Admin | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return readSessionToken(token, process.env.AUTH_SECRET, process.env.ADMIN_GITHUB_ID);
}

/**
 * Call at the start of every admin page, server action and route handler.
 * Layouts and the proxy are never the only guard: a server action can be
 * called directly, without loading any page.
 */
export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function startSession(admin: Admin): Promise<void> {
  const token = await createSessionToken(admin, process.env.AUTH_SECRET);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
