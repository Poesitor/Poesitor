import { startSession } from "@/lib/auth";

// Local development only: sign in as the admin without a GitHub OAuth app.
// `next build` sets NODE_ENV to "production", so in any deployed build this
// always answers 404, and it also refuses anything but a localhost request.

export async function POST(request: Request) {
  const host = new URL(request.url).hostname;
  const adminId = process.env.ADMIN_GITHUB_ID;
  if (process.env.NODE_ENV !== "development" || !["localhost", "127.0.0.1"].includes(host) || !adminId) {
    return new Response("Not found", { status: 404 });
  }
  await startSession({ githubId: adminId, login: "local" });
  return Response.redirect(new URL("/admin", request.url), 303);
}
