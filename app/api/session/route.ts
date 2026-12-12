import { patientsFor, sessionUser } from "@/lib/server/auth";

// Returns the logged-in user and ONLY the patients they are allowed to see.
export async function GET() {
  const user = await sessionUser();
  if (!user) {
    return Response.json({ error: "Not signed in" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json(
    { user, patients: patientsFor(user) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
