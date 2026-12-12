import { cookies } from "next/headers";
import { COOKIE, isJson } from "@/lib/server/auth";

export async function POST(req: Request) {
  if (!isJson(req)) return Response.json({ error: "Expected JSON" }, { status: 415 });
  (await cookies()).delete(COOKIE);
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
