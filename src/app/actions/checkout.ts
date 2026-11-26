"use server";

import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { findCartId } from "@/lib/data/cart";
import { createAddress, getAddress } from "@/lib/data/account";
import { OrderError, cancelOrder, completeTestPayment, getOrderByNumber, placeOrder, retryTestPayment } from "@/lib/data/orders";
import { type ActionResult, addressFromForm, fieldErrors } from "@/lib/validation";

export async function placeOrderAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/checkout");
  const cartId = await findCartId();
  if (!cartId) return { ok: false, message: "Your cart is empty." };

  const paymentMethod = formData.get("paymentMethod");
  if (paymentMethod !== "cod" && paymentMethod !== "test_online") {
    return { ok: false, errors: { paymentMethod: "Choose a payment method." } };
  }

  let address;
  const addressId = String(formData.get("addressId") ?? "");
  if (addressId && addressId !== "new") {
    const saved = await getAddress(user.id, Number(addressId));
    if (!saved) return { ok: false, errors: { addressId: "Choose a delivery address." } };
    address = { name: saved.fullName, phone: saved.phone, line1: saved.line1, line2: saved.line2, landmark: saved.landmark, city: saved.city, state: saved.state, pincode: saved.pincode };
  } else {
    const parsed = addressFromForm(formData);
    if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Please check the delivery address." };
    const a = parsed.data;
    if (formData.get("saveAddress") === "on") await createAddress(user.id, { ...a, isDefault: a.isDefault });
    address = { name: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2, landmark: a.landmark, city: a.city, state: a.state, pincode: a.pincode };
  }

  const expected = Number(formData.get("expectedTotal"));
  let result;
  try {
    result = await placeOrder({
      user,
      cartId,
      address,
      paymentMethod,
      expectedTotal: Number.isFinite(expected) && expected > 0 ? expected : undefined,
    });
  } catch (err) {
    if (err instanceof OrderError) {
      refresh();
      return { ok: false, message: err.message };
    }
    throw err;
  }
  revalidatePath("/", "layout");
  redirect(result.status === "pending_payment" ? `/checkout/pay/${result.orderNumber}` : `/orders/${result.orderNumber}?placed=1`);
}

export async function testPaymentAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const orderNumber = String(formData.get("orderNumber") ?? "");
  const outcome = formData.get("outcome") === "success" ? "success" : "failure";
  try {
    await completeTestPayment(orderNumber, user.id, outcome);
  } catch (err) {
    if (err instanceof OrderError) redirect(`/orders/${encodeURIComponent(orderNumber)}`);
    throw err;
  }
  revalidatePath("/", "layout");
  redirect(outcome === "success" ? `/orders/${orderNumber}?placed=1&paid=1` : `/checkout/pay/${orderNumber}?failed=1`);
}

export async function retryPaymentAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const orderNumber = String(formData.get("orderNumber") ?? "");
  try {
    await retryTestPayment(orderNumber, user.id);
  } catch (err) {
    if (!(err instanceof OrderError)) throw err;
  }
  revalidatePath("/", "layout");
  redirect(`/checkout/pay/${orderNumber}`);
}

export async function cancelMyOrderAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const order = await getOrderByNumber(String(formData.get("orderNumber") ?? ""));
  if (!order || order.userId !== user.id) return { ok: false, message: "Order not found." };
  try {
    await cancelOrder(order.id, { userId: user.id, isAdmin: false }, "Cancelled by customer.");
  } catch (err) {
    if (err instanceof OrderError) return { ok: false, message: err.message };
    throw err;
  }
  refresh();
  return { ok: true, message: "Your order has been cancelled and the items are back in stock." };
}
