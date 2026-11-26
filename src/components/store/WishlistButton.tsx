"use client";

import { Heart } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { toggleWishlistAction } from "@/app/actions/cart";

export function WishlistButton({
  productId,
  initial,
  signedIn,
  variant = "icon",
}: {
  productId: number;
  initial: boolean;
  signedIn: boolean;
  variant?: "icon" | "button";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useOptimistic(initial);

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    startTransition(async () => {
      setSaved(!saved);
      await toggleWishlistAction(productId);
    });
  };

  if (variant === "button") {
    return (
      <button type="button" onClick={onClick} disabled={pending} className="btn-outline w-full sm:w-auto" aria-pressed={saved}>
        <Heart size={18} className={saved ? "text-rose-600" : "text-slate-600"} fill={saved ? "currentColor" : "none"} />
        {saved ? "Saved to wishlist" : "Add to wishlist"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-pressed={saved}
      aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
      className="grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-sm ring-1 ring-slate-200 backdrop-blur transition hover:scale-105"
    >
      <Heart size={17} className={saved ? "text-rose-600" : "text-slate-500"} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
