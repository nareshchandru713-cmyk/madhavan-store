import { z } from "zod";

export type ActionResult<T = undefined> = {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
  data?: T;
};

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export const formValue = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
};

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal",
];

export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .refine((v) => /^(\+91)?[6-9]\d{9}$/.test(v), "Enter a valid 10-digit Indian mobile number");

export const addressSchema = z.object({
  label: z.string().trim().max(30).default("Home").transform((v) => v || "Home"),
  fullName: z.string().trim().min(2, "Enter the recipient's name").max(80),
  phone: phoneSchema,
  line1: z.string().trim().min(5, "Enter the house / flat and street").max(120),
  line2: z.string().trim().max(120).default(""),
  landmark: z.string().trim().max(80).default(""),
  city: z.string().trim().min(2, "Enter the city").max(60),
  state: z.string().refine((v) => INDIAN_STATES.includes(v), "Choose a state"),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit PIN code"),
  isDefault: z.boolean().default(false),
});

export function addressFromForm(fd: FormData) {
  return addressSchema.safeParse({
    label: formValue(fd, "label"),
    fullName: formValue(fd, "fullName"),
    phone: formValue(fd, "phone"),
    line1: formValue(fd, "line1"),
    line2: formValue(fd, "line2"),
    landmark: formValue(fd, "landmark"),
    city: formValue(fd, "city"),
    state: formValue(fd, "state"),
    pincode: formValue(fd, "pincode"),
    isDefault: fd.get("isDefault") === "on",
  });
}
