import { isEphemeralDatabase } from "@/lib/env";

/**
 * Browse-only preview: the catalogue, search and offers work, while sign-in, carts,
 * checkout and the admin are switched off.
 *
 * It is on by default when the store runs on a temporary database (Vercel without a
 * hosted database): every server instance keeps its own copy of the data there, so
 * those features couldn't keep their state between requests. Connecting a hosted
 * database turns the full store back on. BROWSE_ONLY=true|false overrides.
 */
export function isBrowseOnly(): boolean {
  const configured = process.env.BROWSE_ONLY?.trim().toLowerCase();
  if (configured === "true") return true;
  if (configured === "false") return false;
  return isEphemeralDatabase();
}

export const BROWSE_ONLY_MESSAGE = "This live preview is browse-only: shopping, sign-in and checkout are turned off.";
