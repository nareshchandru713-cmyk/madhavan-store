import crypto from "node:crypto";
import { db, type Queryable } from "@/lib/server-db";
import { nowIso } from "@/lib/db";
import { priceCart } from "./cart";

export type OrderStatus = "pending_payment" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";
export type PaymentMethod = "cod" | "test_online" | "demo";
export type PaymentStatus = "pending" | "test_paid" | "failed" | "cod_pending" | "cod_collected" | "test_refunded" | "not_applicable";

export const STATUS_LABEL: Record<OrderStatus | "placed", string> = {
  placed: "Order placed",
  pending_payment: "Awaiting payment",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  pending: "Awaiting test payment",
  test_paid: "Paid (test mode — no real money moved)",
  failed: "Test payment failed",
  cod_pending: "Pay on delivery",
  cod_collected: "Cash collected on delivery",
  test_refunded: "Refunded (test mode)",
  not_applicable: "No payment taken",
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  cod: "Cash on delivery",
  test_online: "Online payment (test mode)",
  demo: "Demo order",
};

/** Allowed admin transitions. */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["confirmed", "cancelled"],
  confirmed: ["processing", "shipped", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export class OrderError extends Error {}

export type OrderItem = {
  id: number;
  productId: number | null;
  productSlug: string | null;
  variantId: number | null;
  sku: string;
  productName: string;
  variantName: string | null;
  imageUrl: string;
  categoryId: number | null;
  unitMrp: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type Order = {
  id: number;
  orderNumber: string;
  userId: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shipping: { name: string; phone: string; line1: string; line2: string; landmark: string; city: string; state: string; pincode: string };
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference: string | null;
  mrpTotal: number;
  itemsSubtotal: number;
  productDiscount: number;
  couponCode: string | null;
  couponDiscount: number;
  shippingFee: number;
  total: number;
  itemCount: number;
  isDemo: boolean;
  isTestMode: boolean;
  notes: string;
  placedAt: string;
  updatedAt: string;
  items: OrderItem[];
  history: Array<{ status: string; note: string; createdAt: string }>;
};

type Row = Record<string, unknown>;

const mapItem = (i: Row): OrderItem => ({
  id: Number(i.id),
  productId: i.product_id == null ? null : Number(i.product_id),
  productSlug: (i.product_slug as string | null) ?? null,
  variantId: i.variant_id == null ? null : Number(i.variant_id),
  sku: String(i.sku),
  productName: String(i.product_name),
  variantName: (i.variant_name as string | null) ?? null,
  imageUrl: String(i.image_url ?? ""),
  categoryId: i.category_id == null ? null : Number(i.category_id),
  unitMrp: Number(i.unit_mrp),
  unitPrice: Number(i.unit_price),
  quantity: Number(i.quantity),
  lineTotal: Number(i.line_total),
});

const mapHistory = (h: Row) => ({ status: String(h.status), note: String(h.note ?? ""), createdAt: String(h.created_at) });

function mapOrder(r: Row, items: OrderItem[] = [], history: Order["history"] = []): Order {
  return {
    id: Number(r.id),
    orderNumber: String(r.order_number),
    userId: r.user_id == null ? null : Number(r.user_id),
    customerName: String(r.customer_name),
    customerEmail: String(r.customer_email),
    customerPhone: String(r.customer_phone ?? ""),
    shipping: {
      name: String(r.ship_name),
      phone: String(r.ship_phone),
      line1: String(r.ship_line1),
      line2: String(r.ship_line2 ?? ""),
      landmark: String(r.ship_landmark ?? ""),
      city: String(r.ship_city),
      state: String(r.ship_state),
      pincode: String(r.ship_pincode),
    },
    status: r.status as OrderStatus,
    paymentMethod: r.payment_method as PaymentMethod,
    paymentStatus: r.payment_status as PaymentStatus,
    paymentReference: (r.payment_reference as string | null) ?? null,
    mrpTotal: Number(r.mrp_total),
    itemsSubtotal: Number(r.items_subtotal),
    productDiscount: Number(r.product_discount),
    couponCode: (r.coupon_code as string | null) ?? null,
    couponDiscount: Number(r.coupon_discount),
    shippingFee: Number(r.shipping_fee),
    total: Number(r.total),
    itemCount: Number(r.item_count),
    isDemo: Boolean(r.is_demo),
    isTestMode: Boolean(r.is_test_mode),
    notes: String(r.notes ?? ""),
    placedAt: String(r.placed_at),
    updatedAt: String(r.updated_at),
    items,
    history,
  };
}

const ITEMS_SELECT = "SELECT oi.*, p.slug AS product_slug FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id";
const HISTORY_SELECT = "SELECT order_id, status, note, created_at FROM order_status_history";

/** Load one order with its items and status history. */
async function loadOrder(where: "id" | "order_number", value: number | string, q: Queryable): Promise<Order | null> {
  const row = await q.get<Row>(`SELECT * FROM orders WHERE ${where} = ?`, [value]);
  if (!row) return null;
  const id = Number(row.id);
  const items = await q.all<Row>(`${ITEMS_SELECT} WHERE oi.order_id = ? ORDER BY oi.id`, [id]);
  const history = await q.all<Row>(`${HISTORY_SELECT} WHERE order_id = ? ORDER BY created_at, id`, [id]);
  return mapOrder(row, items.map(mapItem), history.map(mapHistory));
}

export type ShippingAddress = Order["shipping"];

async function newOrderNumber(q: Queryable): Promise<string> {
  const d = new Date();
  const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  for (;;) {
    const candidate = `MDV-${stamp}-${crypto.randomInt(10000, 99999)}`;
    if (!(await q.get("SELECT 1 AS found FROM orders WHERE order_number = ?", [candidate]))) return candidate;
  }
}

/**
 * Turn the user's cart into an order. Everything — validation, stock checks,
 * totals, stock decrement, coupon usage and clearing the cart — happens in a
 * single transaction so the recorded amount always equals the amount shown.
 */
export async function placeOrder(input: {
  user: { id: number; name: string; email: string; phone: string };
  cartId: number;
  address: ShippingAddress;
  paymentMethod: "cod" | "test_online";
  expectedTotal?: number;
}): Promise<{ orderNumber: string; status: OrderStatus }> {
  return db().tx(async (q) => {
    const cart = await priceCart(input.cartId, input.user.id, new Date(), q);
    if (!cart.lines.length) throw new OrderError("Your cart is empty.");
    const problem = cart.lines.find((l) => l.purchasableQty <= 0 || l.purchasableQty !== l.quantity);
    if (problem) throw new OrderError(`${problem.name}: ${problem.issue ?? "not available in the requested quantity."}`);
    if (cart.couponCode && cart.coupon && !cart.coupon.ok) {
      throw new OrderError(`Coupon ${cart.coupon.code} can't be applied: ${cart.coupon.reason} Remove it to continue.`);
    }
    if (input.expectedTotal != null && input.expectedTotal !== cart.totals.total) {
      throw new OrderError("Prices in your cart changed while you were checking out. Please review the updated total and place the order again.");
    }

    const t = cart.totals;
    const isCod = input.paymentMethod === "cod";
    const status: OrderStatus = isCod ? "confirmed" : "pending_payment";
    const orderNumber = await newOrderNumber(q);
    const now = nowIso();
    const couponCode = cart.coupon?.ok ? cart.coupon.code : null;

    const { lastInsertRowid: orderId } = await q.run(
      `INSERT INTO orders (order_number, user_id, customer_name, customer_email, customer_phone, ship_name, ship_phone, ship_line1, ship_line2,
                           ship_landmark, ship_city, ship_state, ship_pincode, status, payment_method, payment_status, mrp_total, items_subtotal,
                           product_discount, coupon_code, coupon_discount, shipping_fee, total, item_count, is_demo, is_test_mode, notes, placed_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, '', ?, ?)`,
      [
        orderNumber, input.user.id, input.user.name, input.user.email, input.user.phone,
        input.address.name, input.address.phone, input.address.line1, input.address.line2, input.address.landmark,
        input.address.city, input.address.state, input.address.pincode,
        status, input.paymentMethod, isCod ? "cod_pending" : "pending",
        t.mrpTotal, t.itemsSubtotal, t.productDiscount, couponCode, t.couponDiscount, t.shippingFee, t.total, t.itemCount, now, now,
      ],
    );

    for (const line of cart.lines) {
      const qty = line.purchasableQty;
      // Decrement only if enough stock is left; RETURNING gives the balance after the sale.
      const balance =
        line.variantId != null
          ? await q.get<{ n: number }>(
              "UPDATE product_variants SET stock_quantity = stock_quantity - ? WHERE id = ? AND stock_quantity >= ? RETURNING stock_quantity AS n",
              [qty, line.variantId, qty],
            )
          : await q.get<{ n: number }>(
              "UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ? AND stock_quantity >= ? RETURNING stock_quantity AS n",
              [qty, line.productId, qty],
            );
      if (!balance) throw new OrderError(`${line.name} just went out of stock. Please update your cart.`);
      await q.run(
        `INSERT INTO order_items (order_id, product_id, variant_id, sku, product_name, variant_name, image_url, category_id, unit_mrp, unit_price, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderId, line.productId, line.variantId, line.sku, line.name, line.variantName, line.image ?? "", line.categoryId, line.unitMrp, line.unitPrice, qty, line.unitPrice * qty],
      );
      await q.run(
        `INSERT INTO inventory_movements (product_id, variant_id, change, reason, reference, note, balance_after, is_demo, created_by)
         VALUES (?, ?, ?, 'sale', ?, 'Customer order', ?, 0, ?)`,
        [line.productId, line.variantId, -qty, orderNumber, balance.n, input.user.id],
      );
    }

    if (couponCode) {
      const used = await q.run(
        "UPDATE coupons SET used_count = used_count + 1 WHERE code = ? COLLATE NOCASE AND (usage_limit IS NULL OR used_count < usage_limit)",
        [couponCode],
      );
      if (used.changes !== 1) throw new OrderError(`Coupon ${couponCode} has reached its usage limit.`);
    }

    const history = "INSERT INTO order_status_history (order_id, status, note, created_at) VALUES (?, ?, ?, ?)";
    await q.run(history, [orderId, "placed", isCod ? "Order placed — cash on delivery" : "Order placed — awaiting test-mode payment", now]);
    if (isCod) await q.run(history, [orderId, "confirmed", "Order confirmed (pay on delivery)", now]);

    await q.run("DELETE FROM cart_items WHERE cart_id = ?", [input.cartId]);
    await q.run("UPDATE carts SET coupon_code = NULL, updated_at = ? WHERE id = ?", [now, input.cartId]);
    return { orderNumber, status };
  });
}

export async function getOrderByNumber(orderNumber: string, q: Queryable = db()): Promise<Order | null> {
  return loadOrder("order_number", orderNumber, q);
}

export async function getOrderById(id: number, q: Queryable = db()): Promise<Order | null> {
  return loadOrder("id", id, q);
}

/** A customer's orders with their items and history (three queries in all). */
export async function listOrdersForUser(userId: number): Promise<Order[]> {
  const [rows, items, history] = await Promise.all([
    db().all<Row>("SELECT * FROM orders WHERE user_id = ? ORDER BY placed_at DESC", [userId]),
    db().all<Row>(`${ITEMS_SELECT} WHERE oi.order_id IN (SELECT id FROM orders WHERE user_id = ?) ORDER BY oi.id`, [userId]),
    db().all<Row>(`${HISTORY_SELECT} WHERE order_id IN (SELECT id FROM orders WHERE user_id = ?) ORDER BY created_at, id`, [userId]),
  ]);
  const itemsByOrder = new Map<number, OrderItem[]>();
  for (const i of items) {
    const list = itemsByOrder.get(Number(i.order_id)) ?? [];
    list.push(mapItem(i));
    itemsByOrder.set(Number(i.order_id), list);
  }
  const historyByOrder = new Map<number, Order["history"]>();
  for (const h of history) {
    const list = historyByOrder.get(Number(h.order_id)) ?? [];
    list.push(mapHistory(h));
    historyByOrder.set(Number(h.order_id), list);
  }
  return rows.map((r) => mapOrder(r, itemsByOrder.get(Number(r.id)) ?? [], historyByOrder.get(Number(r.id)) ?? []));
}

/** Simulated payment gateway for test mode. No real money is ever moved. */
export async function completeTestPayment(orderNumber: string, userId: number, outcome: "success" | "failure"): Promise<Order> {
  return db().tx(async (q) => {
    const order = await getOrderByNumber(orderNumber, q);
    if (!order || order.userId !== userId) throw new OrderError("Order not found.");
    if (order.paymentMethod !== "test_online" || order.status !== "pending_payment") throw new OrderError("This order is not awaiting payment.");
    const now = nowIso();
    if (outcome === "success") {
      const reference = `TEST-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
      await q.run("UPDATE orders SET status = 'confirmed', payment_status = 'test_paid', payment_reference = ?, updated_at = ? WHERE id = ?", [reference, now, order.id]);
      await q.run("INSERT INTO order_status_history (order_id, status, note, created_at) VALUES (?, 'confirmed', ?, ?)", [
        order.id,
        `Test-mode payment approved (ref ${reference}). No real money was charged.`,
        now,
      ]);
    } else {
      await q.run("UPDATE orders SET payment_status = 'failed', updated_at = ? WHERE id = ?", [now, order.id]);
      await q.run("INSERT INTO order_status_history (order_id, status, note, created_at) VALUES (?, 'pending_payment', ?, ?)", [
        order.id,
        "Test-mode payment declined. You can retry or cancel the order.",
        now,
      ]);
    }
    return (await getOrderByNumber(orderNumber, q))!;
  });
}

export async function retryTestPayment(orderNumber: string, userId: number): Promise<void> {
  const order = await getOrderByNumber(orderNumber);
  if (!order || order.userId !== userId) throw new OrderError("Order not found.");
  if (order.status === "pending_payment" && order.paymentStatus === "failed") {
    await db().run("UPDATE orders SET payment_status = 'pending', updated_at = ? WHERE id = ? AND status = 'pending_payment' AND payment_status = 'failed'", [
      nowIso(),
      order.id,
    ]);
  }
}

/** Cancel an order and put the stock back. */
export async function cancelOrder(orderId: number, actor: { userId: number; isAdmin: boolean }, note: string): Promise<Order> {
  return db().tx(async (q) => {
    const order = await getOrderById(orderId, q);
    if (!order) throw new OrderError("Order not found.");
    if (!actor.isAdmin && order.userId !== actor.userId) throw new OrderError("Order not found.");
    if (!["pending_payment", "confirmed", "processing"].includes(order.status)) {
      throw new OrderError(`An order that is ${STATUS_LABEL[order.status].toLowerCase()} can't be cancelled.`);
    }
    const now = nowIso();
    for (const item of order.items) {
      if (item.productId == null) continue;
      if (item.variantId != null) {
        const changed = await q.run("UPDATE product_variants SET stock_quantity = stock_quantity + ? WHERE id = ?", [item.quantity, item.variantId]);
        if (changed.changes === 0) continue;
      } else {
        await q.run("UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?", [item.quantity, item.productId]);
      }
      await q.run(
        `INSERT INTO inventory_movements (product_id, variant_id, change, reason, reference, note, is_demo, created_by)
         VALUES (?, ?, ?, 'cancellation', ?, 'Stock returned after cancellation', ?, ?)`,
        [item.productId, item.variantId, item.quantity, order.orderNumber, order.isDemo ? 1 : 0, actor.userId],
      );
    }
    if (order.couponCode) {
      await q.run("UPDATE coupons SET used_count = MAX(0, used_count - 1) WHERE code = ? COLLATE NOCASE", [order.couponCode]);
    }
    const paymentStatus: PaymentStatus =
      order.paymentStatus === "test_paid" ? "test_refunded" : order.paymentStatus === "not_applicable" ? "not_applicable" : order.paymentMethod === "cod" ? "not_applicable" : order.paymentStatus === "failed" ? "failed" : "not_applicable";
    await q.run("UPDATE orders SET status = 'cancelled', payment_status = ?, updated_at = ? WHERE id = ?", [paymentStatus, now, order.id]);
    await q.run("INSERT INTO order_status_history (order_id, status, note, created_at) VALUES (?, 'cancelled', ?, ?)", [
      order.id,
      note + (paymentStatus === "test_refunded" ? " Test-mode payment marked as refunded." : ""),
      now,
    ]);
    return (await getOrderById(order.id, q))!;
  });
}

export async function updateOrderStatus(orderId: number, next: OrderStatus, actorId: number, note = ""): Promise<Order> {
  // Cancellation re-checks the current status inside its own transaction.
  if (next === "cancelled") return cancelOrder(orderId, { userId: actorId, isAdmin: true }, note || "Cancelled by store admin.");
  return db().tx(async (q) => {
    const order = await getOrderById(orderId, q);
    if (!order) throw new OrderError("Order not found.");
    if (!NEXT_STATUSES[order.status].includes(next)) {
      throw new OrderError(`Can't move an order from ${STATUS_LABEL[order.status]} to ${STATUS_LABEL[next]}.`);
    }
    if (next === "confirmed" && order.paymentMethod === "test_online" && order.paymentStatus !== "test_paid") {
      throw new OrderError("This order hasn't been paid yet. It is confirmed automatically once the test payment succeeds.");
    }
    const now = nowIso();
    const payment = next === "delivered" && order.paymentStatus === "cod_pending" ? "cod_collected" : order.paymentStatus;
    await q.run("UPDATE orders SET status = ?, payment_status = ?, updated_at = ? WHERE id = ?", [next, payment, now, orderId]);
    await q.run("INSERT INTO order_status_history (order_id, status, note, created_at) VALUES (?, ?, ?, ?)", [
      orderId,
      next,
      note || `Marked as ${STATUS_LABEL[next].toLowerCase()} by store admin`,
      now,
    ]);
    return (await getOrderById(orderId, q))!;
  });
}

export type AdminOrderFilter = { status?: string; q?: string; kind?: "all" | "demo" | "real"; page?: number; perPage?: number };

export async function listOrdersAdmin(filter: AdminOrderFilter): Promise<{ orders: Order[]; total: number; pageCount: number; page: number }> {
  const clauses: string[] = [];
  const params: Record<string, string | number> = {};
  if (filter.status && filter.status !== "all") {
    clauses.push("status = @status");
    params.status = filter.status;
  }
  if (filter.kind === "demo") clauses.push("is_demo = 1");
  if (filter.kind === "real") clauses.push("is_demo = 0");
  if (filter.q?.trim()) {
    clauses.push("(order_number LIKE @q OR customer_name LIKE @q OR customer_email LIKE @q)");
    params.q = `%${filter.q.trim()}%`;
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const perPage = filter.perPage ?? 25;
  const total = (await db().get<{ n: number }>(`SELECT COUNT(*) AS n FROM orders ${where}`, params))?.n ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(Math.max(1, filter.page ?? 1), pageCount);
  const rows = await db().all<Row>(`SELECT * FROM orders ${where} ORDER BY placed_at DESC LIMIT @limit OFFSET @offset`, {
    ...params,
    limit: perPage,
    offset: (page - 1) * perPage,
  });
  return { orders: rows.map((r) => mapOrder(r)), total, pageCount, page };
}
