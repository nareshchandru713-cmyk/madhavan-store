import { NextResponse } from "next/server";
import { searchSuggestions } from "@/lib/data/catalog";

export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").slice(0, 80);
  return NextResponse.json({ items: await searchSuggestions(q) }, { headers: { "Cache-Control": "no-store" } });
}
