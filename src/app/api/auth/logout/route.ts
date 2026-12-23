import { endSession } from "@/lib/auth";

// POST only, so a link on another site can't sign you out.
export async function POST(request: Request) {
  await endSession();
  return Response.redirect(new URL("/admin/login", request.url), 303);
}
