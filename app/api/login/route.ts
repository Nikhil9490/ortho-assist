import { cookies } from "next/headers";
import { COOKIE, isJson, login, sessionCookieOptions } from "@/lib/server/auth";

export async function POST(req: Request) {
  if (!isJson(req)) return Response.json({ error: "Expected JSON" }, { status: 415 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const { username, password } = (body ?? {}) as { username?: unknown; password?: unknown };
  if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
    return Response.json({ error: "Username and password are required." }, { status: 400 });
  }
  if (username.length > 100 || password.length > 200) {
    return Response.json({ error: "Invalid username or password." }, { status: 401 });
  }

  const result = login(username, password);
  if (!result.ok) {
    return Response.json(
      { error: result.message },
      {
        status: result.status,
        headers: result.retryAfter ? { "Retry-After": String(result.retryAfter) } : undefined,
      },
    );
  }
  (await cookies()).set(COOKIE, result.token, sessionCookieOptions);
  return Response.json({ user: result.user }, { headers: { "Cache-Control": "no-store" } });
}
