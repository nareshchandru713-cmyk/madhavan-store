import fs from "node:fs";
import path from "node:path";
import { getUploadDir } from "@/lib/env";

const TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

/** Serves product images uploaded from the admin dashboard (stored outside /public). */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const match = /^[0-9a-f-]{36}\.(png|jpg|webp|gif|avif)$/.exec(file);
  if (!match) return new Response("Not found", { status: 404 });
  const full = path.join(getUploadDir(), file);
  if (!fs.existsSync(full)) return new Response("Not found", { status: 404 });
  return new Response(fs.readFileSync(full), {
    headers: {
      "Content-Type": TYPES[match[1]],
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
