/**
 * Demonstration records for the demo environment. Every record created from this
 * file is flagged is_demo = 1 and is clearly labelled in the UI. Emails use the
 * reserved example.com domain and phone numbers are placeholders.
 */
import { SEASONS, seasonFor, seasonWindow } from "@/data/banners";

export type DemoAddress = {
  label: string;
  line1: string;
  line2: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
};

export type DemoCustomer = {
  key: string;
  name: string;
  email: string;
  phone: string;
  addresses: DemoAddress[];
};

/** Demo sign-in passwords. Override with env vars; see .env.example. */
export const demoAdminPassword = () => process.env.DEMO_ADMIN_PASSWORD || "Admin@Demo2026";
export const demoCustomerPassword = () => process.env.DEMO_CUSTOMER_PASSWORD || "Shopper@Demo2026";

export const DEMO_ADMIN = {
  name: "Store Admin (demo)",
  email: (process.env.DEMO_ADMIN_EMAIL || "admin@example.com").toLowerCase(),
  phone: "+91 90000 00001",
};

export const DEMO_CUSTOMERS: DemoCustomer[] = [
  {
    key: "priya",
    name: "Priya Sharma",
    email: "priya.sharma@example.com",
    phone: "+91 90000 00101",
    addresses: [
      { label: "Home", line1: "Flat 302, Lakeview Residency, 14th Cross", line2: "HSR Layout, Sector 2", landmark: "Near Agara Lake", city: "Bengaluru", state: "Karnataka", pincode: "560102" },
      { label: "Work", line1: "Level 5, Banyan Tech Park, Outer Ring Road", line2: "Bellandur", landmark: "", city: "Bengaluru", state: "Karnataka", pincode: "560103" },
    ],
  },
  {
    key: "arjun",
    name: "Arjun Mehta",
    email: "arjun.mehta@example.com",
    phone: "+91 90000 00102",
    addresses: [
      { label: "Home", line1: "B-1104, Seabreeze Towers, Linking Road", line2: "Bandra West", landmark: "Near the promenade", city: "Mumbai", state: "Maharashtra", pincode: "400050" },
    ],
  },
  {
    key: "ananya",
    name: "Ananya Iyer",
    email: "ananya.iyer@example.com",
    phone: "+91 90000 00103",
    addresses: [
      { label: "Home", line1: "12, 3rd Main Road, Gandhi Nagar", line2: "Adyar", landmark: "Near the bus depot", city: "Chennai", state: "Tamil Nadu", pincode: "600020" },
    ],
  },
  {
    key: "rohan",
    name: "Rohan Gupta",
    email: "rohan.gupta@example.com",
    phone: "+91 90000 00104",
    addresses: [
      { label: "Home", line1: "House 47, Block C, Pushp Vihar Lane", line2: "Saket", landmark: "Near the community park", city: "New Delhi", state: "Delhi", pincode: "110017" },
      { label: "Parents", line1: "21, Civil Lines", line2: "", landmark: "Opposite the post office", city: "Lucknow", state: "Uttar Pradesh", pincode: "226001" },
    ],
  },
  {
    key: "kavya",
    name: "Kavya Reddy",
    email: "kavya.reddy@example.com",
    phone: "+91 90000 00105",
    addresses: [
      { label: "Home", line1: "Plot 18, Road No. 12", line2: "Banjara Hills", landmark: "Behind the shopping centre", city: "Hyderabad", state: "Telangana", pincode: "500034" },
    ],
  },
  {
    key: "vikram",
    name: "Vikram Singh",
    email: "vikram.singh@example.com",
    phone: "+91 90000 00106",
    addresses: [
      { label: "Home", line1: "22, Shanti Path", line2: "C-Scheme", landmark: "Near the circle", city: "Jaipur", state: "Rajasthan", pincode: "302001" },
    ],
  },
  {
    key: "sneha",
    name: "Sneha Patil",
    email: "sneha.patil@example.com",
    phone: "+91 90000 00107",
    addresses: [
      { label: "Home", line1: "A-6, Sai Kripa Society, Baner Road", line2: "Baner", landmark: "Near the main junction", city: "Pune", state: "Maharashtra", pincode: "411045" },
    ],
  },
  {
    key: "farhan",
    name: "Farhan Qureshi",
    email: "farhan.qureshi@example.com",
    phone: "+91 90000 00108",
    addresses: [
      { label: "Home", line1: "9/2, Elgin Road", line2: "Bhowanipore", landmark: "", city: "Kolkata", state: "West Bengal", pincode: "700020" },
    ],
  },
];

export type DemoCoupon = {
  code: string;
  title: string;
  description: string;
  type: "percent" | "flat";
  /** Percent, or rupees for flat coupons. */
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  category: string | null;
  firstOrderOnly: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  usageLimit: number | null;
};

const DAY = 86_400_000;

export function demoCoupons(now: Date): DemoCoupon[] {
  const ago = (d: number) => new Date(now.getTime() - d * DAY);
  const ahead = (d: number) => new Date(now.getTime() + d * DAY);
  const season = seasonFor(now);
  const window = seasonWindow(season, now);
  const s = SEASONS[season];
  return [
    { code: "WELCOME10", title: "10% off your first order", description: "10% off (up to ₹250) on your first order above ₹499.", type: "percent", value: 10, minOrder: 499, maxDiscount: 250, category: null, firstOrderOnly: true, startsAt: ago(90), endsAt: null, usageLimit: null },
    { code: "FLAT150", title: "Flat ₹150 off", description: "₹150 off on orders above ₹999.", type: "flat", value: 150, minOrder: 999, maxDiscount: null, category: null, firstOrderOnly: false, startsAt: ago(90), endsAt: ahead(60), usageLimit: 1000 },
    { code: s.code, title: `${s.label}: extra 20% off`, description: "20% off (up to ₹1,000) on orders above ₹1,999.", type: "percent", value: 20, minOrder: 1999, maxDiscount: 1000, category: null, firstOrderOnly: false, startsAt: window.start, endsAt: window.end, usageLimit: 5000 },
    { code: "GROCERY15", title: "15% off groceries", description: "15% off (up to ₹200) when your groceries add up to ₹600 or more.", type: "percent", value: 15, minOrder: 600, maxDiscount: 200, category: "groceries", firstOrderOnly: false, startsAt: ago(90), endsAt: ahead(45), usageLimit: null },
    { code: "FASHION25", title: "25% off fashion", description: "25% off (up to ₹600) on clothing worth ₹1,499 or more.", type: "percent", value: 25, minOrder: 1499, maxDiscount: 600, category: "clothing", firstOrderOnly: false, startsAt: ago(90), endsAt: ahead(30), usageLimit: null },
    { code: "TECH5", title: "5% off electronics", description: "5% off (up to ₹2,500) on electronics worth ₹9,999 or more.", type: "percent", value: 5, minOrder: 9999, maxDiscount: 2500, category: "electronics", firstOrderOnly: false, startsAt: ago(90), endsAt: ahead(30), usageLimit: null },
    { code: "HOME10", title: "10% off household", description: "10% off (up to ₹300) on household essentials worth ₹499 or more.", type: "percent", value: 10, minOrder: 499, maxDiscount: 300, category: "household", firstOrderOnly: false, startsAt: ago(90), endsAt: ahead(45), usageLimit: null },
    { code: "DIWALI30", title: "Festive 30% off", description: "Festive-season offer — 30% off (up to ₹1,500) on orders above ₹999. Kept to demonstrate expired-coupon handling.", type: "percent", value: 30, minOrder: 999, maxDiscount: 1500, category: null, firstOrderOnly: false, startsAt: ago(70), endsAt: ago(20), usageLimit: null },
  ];
}

export type DemoOrderStatus = "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";

export type DemoOrder = {
  number: string;
  customer: string;
  daysAgo: number;
  status: DemoOrderStatus;
  /** [sku, quantity, variant suffix] */
  items: Array<[string, number, string?]>;
  coupon?: string;
};

export const DEMO_ORDERS: DemoOrder[] = [
  { number: "MDV-DEMO-1001", customer: "priya", daysAgo: 68, status: "delivered", items: [["EL-HPH-001", 1], ["GR-BEV-001", 2]] },
  { number: "MDV-DEMO-1002", customer: "arjun", daysAgo: 64, status: "delivered", items: [["CL-SHO-001", 1, "UK9"], ["CL-TSH-001", 2, "L"]], coupon: "FASHION25" },
  { number: "MDV-DEMO-1003", customer: "ananya", daysAgo: 60, status: "delivered", items: [["GR-RIC-001", 1, "5KG"], ["GR-PUL-001", 2], ["GR-SPC-001", 1], ["GR-OIL-001", 2, "1L"]], coupon: "GROCERY15" },
  { number: "MDV-DEMO-1004", customer: "rohan", daysAgo: 55, status: "delivered", items: [["EL-LAP-001", 1], ["EL-ACC-002", 1]], coupon: "TECH5" },
  { number: "MDV-DEMO-1005", customer: "kavya", daysAgo: 51, status: "delivered", items: [["HH-KIT-001", 1], ["HH-STO-001", 2]] },
  { number: "MDV-DEMO-1006", customer: "vikram", daysAgo: 47, status: "cancelled", items: [["EL-HOM-001", 1]] },
  { number: "MDV-DEMO-1007", customer: "sneha", daysAgo: 44, status: "delivered", items: [["CL-WTP-002", 2, "M"], ["CL-DRS-001", 1, "S"]] },
  { number: "MDV-DEMO-1008", customer: "farhan", daysAgo: 40, status: "delivered", items: [["EL-SWT-001", 1], ["EL-PWB-001", 1]], coupon: "FLAT150" },
  { number: "MDV-DEMO-1009", customer: "priya", daysAgo: 35, status: "delivered", items: [["HH-CLN-001", 1, "2L"], ["HH-DET-001", 1, "2L"], ["HH-TIS-002", 1]], coupon: "HOME10" },
  { number: "MDV-DEMO-1010", customer: "arjun", daysAgo: 30, status: "delivered", items: [["GR-WHF-001", 1, "10KG"], ["GR-SUG-001", 2], ["GR-SLT-001", 1], ["GR-BIS-001", 2]] },
  { number: "MDV-DEMO-1011", customer: "ananya", daysAgo: 24, status: "delivered", items: [["CL-HOD-001", 1, "M"], ["CL-SPT-002", 1, "S"]] },
  { number: "MDV-DEMO-1012", customer: "rohan", daysAgo: 19, status: "delivered", items: [["EL-KBD-001", 1, "BRN"], ["EL-ACC-001", 1]] },
  { number: "MDV-DEMO-1013", customer: "kavya", daysAgo: 14, status: "shipped", items: [["GR-RIC-002", 1], ["GR-PUL-002", 1], ["GR-SNK-001", 2], ["GR-BEV-001", 1]] },
  { number: "MDV-DEMO-1014", customer: "vikram", daysAgo: 11, status: "shipped", items: [["EL-HOM-002", 1], ["HH-UTL-001", 2]] },
  { number: "MDV-DEMO-1015", customer: "sneha", daysAgo: 8, status: "delivered", items: [["HH-DEC-001", 1], ["HH-LGT-002", 2]] },
  { number: "MDV-DEMO-1016", customer: "farhan", daysAgo: 6, status: "processing", items: [["CL-JKT-001", 1, "L"], ["CL-MSH-002", 1, "L"]] },
  { number: "MDV-DEMO-1017", customer: "priya", daysAgo: 4, status: "shipped", items: [["EL-SPH-001", 1, "8-256"]] },
  { number: "MDV-DEMO-1018", customer: "arjun", daysAgo: 3, status: "processing", items: [["HH-KIT-002", 1], ["HH-BTH-002", 1]] },
  { number: "MDV-DEMO-1019", customer: "ananya", daysAgo: 2, status: "confirmed", items: [["GR-OIL-002", 2], ["GR-SUG-002", 1], ["GR-WHF-002", 1]] },
  { number: "MDV-DEMO-1020", customer: "rohan", daysAgo: 1, status: "confirmed", items: [["EL-SPK-001", 1], ["CL-ACC-001", 1]] },
  { number: "MDV-DEMO-1021", customer: "kavya", daysAgo: 0.4, status: "cancelled", items: [["CL-DRS-002", 1, "M"]] },
];

/** Items waiting in demo shoppers' carts: [sku, qty, variant suffix]. */
export const DEMO_CARTS: Record<string, Array<[string, number, string?]>> = {
  priya: [["EL-HPH-002", 1], ["GR-BIS-001", 2]],
  arjun: [["CL-SHO-001", 1, "UK9"]],
  kavya: [["GR-WHF-001", 1, "5KG"], ["GR-PUL-001", 2], ["GR-BEV-001", 1]],
};

export const DEMO_WISHLISTS: Record<string, string[]> = {
  priya: ["EL-CAM-001", "EL-SWT-002", "CL-DRS-001"],
  rohan: ["EL-LAP-002", "EL-KBD-001"],
  ananya: ["CL-WTP-002", "CL-DRS-002", "HH-DEC-001"],
  sneha: ["HH-KIT-001", "HH-STO-002"],
  vikram: ["EL-HOM-001", "EL-HOM-002"],
};

/** Supplier restocks recorded in the inventory log: [sku, quantity, days ago]. */
export const DEMO_RESTOCKS: Array<[string, number, number]> = [
  ["EL-HPH-001", 40, 30],
  ["EL-PWB-001", 50, 28],
  ["CL-ACC-001", 30, 26],
  ["HH-CLN-002", 80, 25],
  ["HH-LGT-001", 100, 22],
  ["GR-PUL-001", 120, 20],
  ["GR-SUG-001", 200, 18],
  ["GR-BEV-001", 60, 15],
];
