import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { isDemoEnv, isEphemeralDatabase } from "@/lib/env";
import { isBrowseOnly } from "@/lib/browse-only";

/** Thin strip shown on every page of the demo environment. */
export function DemoNotice() {
  if (!isDemoEnv()) return null;
  const browseOnly = isBrowseOnly();
  return (
    <div className="bg-slate-900 text-slate-100">
      <div className="container-page flex flex-wrap items-center justify-center gap-x-2 gap-y-1 py-2 text-center text-xs">
        <FlaskConical size={14} className="text-marigold-300" />
        {browseOnly ? (
          <span>
            <strong className="font-semibold text-white">Browse-only preview.</strong> Explore the sample catalogue, search, deals and offers — shopping,
            sign-in and checkout are turned off here.
          </span>
        ) : (
          <>
            <span>
              <strong className="font-semibold text-white">Demo store.</strong> Sample catalogue, demo reviews and test-mode payments — no real money is
              charged and no orders are shipped.
              {isEphemeralDatabase() && " Demo data resets from time to time, so carts, orders and sign-ins are temporary."}
            </span>
            <Link href="/login" className="font-semibold text-marigold-300 underline-offset-2 hover:underline">
              Try the demo accounts
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
