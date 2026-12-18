/**
 * Demo-only credential hashing. In a production deployment authentication is
 * handled by Supabase Auth; this local implementation exists so the demo never
 * stores plaintext passwords in localStorage.
 */
const PEPPER = "warmconnect.demo.v1:";

/** SHA-256 of PEPPER + "demo1234" — the shared demo account password. */
export const DEMO_PASSWORD_HASH =
  "d79e840af7a74261ea7ef9915e9f17e53168810c68f8ccd87ab4ce7a9a7b9aab";

export async function hashPassword(password: string): Promise<string> {
  const bytes = new TextEncoder().encode(PEPPER + password);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
