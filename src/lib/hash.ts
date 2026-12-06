/**
 * Demo-only credential hashing. In a production deployment authentication is
 * handled by Supabase Auth; this local implementation exists so the demo never
 * stores plaintext passwords in localStorage.
 */
const PEPPER = "warmconnect.demo.v1:";

export async function hashPassword(password: string): Promise<string> {
  const bytes = new TextEncoder().encode(PEPPER + password);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
