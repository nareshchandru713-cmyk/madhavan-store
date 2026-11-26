import { afterEach, describe, expect, it } from "vitest";

const KEYS = ["BROWSE_ONLY", "VERCEL", "DATABASE_PATH", "TURSO_DATABASE_URL", "LIBSQL_URL", "DATABASE_URL", "APP_ENV"] as const;
const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));

afterEach(() => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

describe("browse-only preview", () => {
  it("is on for Vercel without a hosted database, and off once one is connected", async () => {
    const { isBrowseOnly } = await import("@/lib/browse-only");
    for (const k of KEYS) delete process.env[k];
    expect(isBrowseOnly()).toBe(false); // local data/demo.sqlite
    process.env.VERCEL = "1";
    expect(isBrowseOnly()).toBe(true); // temporary per-instance database in /tmp
    process.env.BROWSE_ONLY = "false";
    expect(isBrowseOnly()).toBe(false); // explicit override
    delete process.env.BROWSE_ONLY;
    process.env.TURSO_DATABASE_URL = "libsql://example-db.turso.io";
    expect(isBrowseOnly()).toBe(false); // shared database: full store
    process.env.BROWSE_ONLY = "true";
    expect(isBrowseOnly()).toBe(true);
  });

  it("refuses add-to-cart and sign-in with a clear message and has no signed-in user", async () => {
    process.env.BROWSE_ONLY = "true";
    const { BROWSE_ONLY_MESSAGE } = await import("@/lib/browse-only");
    const { addToCartAction, buyNowAction } = await import("@/app/actions/cart");
    const { loginAction, registerAction } = await import("@/app/actions/auth");
    const { getCurrentUser } = await import("@/lib/auth/session");
    const refused = { ok: false, message: BROWSE_ONLY_MESSAGE };

    expect(await addToCartAction({ productId: 1, quantity: 1 })).toEqual(refused);
    expect(await buyNowAction({ productId: 1, quantity: 1 })).toEqual(refused);
    const form = new FormData();
    form.set("email", "shopper@example.com");
    form.set("password", "not-used");
    expect(await loginAction(null, form)).toEqual(refused);
    expect(await registerAction(null, form)).toEqual(refused);
    expect(await getCurrentUser()).toBeNull();
  });
});
