import { type NextRequest, NextResponse } from "next/server";
import { readSessionToken, SESSION_COOKIE } from "@/lib/session";

// Sends anyone without a valid admin session to the sign-in page with a real
// redirect, before any admin page renders. This is the first check, not the
// only one: every admin page and server action checks the session again.

export async function proxy(request: NextRequest) {
  const admin = await readSessionToken(
    request.cookies.get(SESSION_COOKIE)?.value,
    process.env.AUTH_SECRET,
    process.env.ADMIN_GITHUB_ID,
  );
  if (admin) return NextResponse.next();
  return NextResponse.redirect(new URL("/admin/login", request.url));
}

export const config = {
  // Everything under /admin except the sign-in page itself.
  matcher: ["/admin", "/admin/((?!login).*)"],
};
