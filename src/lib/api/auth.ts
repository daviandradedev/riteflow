import { cache } from "react";
import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";

export const getSession = cache(async () => {
  try {
    const auth = getAuth();
    if (!auth) return null;
    return await auth.api.getSession({
      headers: await headers(),
      query: { disableRefresh: true },
    });
  } catch (error) {
    console.error("Failed to resolve auth session", error);
    return null;
  }
});

export async function getCurrentUser() {
  const session = await getSession();
  return session?.user ?? null;
}
