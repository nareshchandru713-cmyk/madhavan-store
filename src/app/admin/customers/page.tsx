import type { Metadata } from "next";
import Link from "next/link";
import { listCustomers } from "@/lib/data/admin";
import { formatDate } from "@/lib/format";
import { formatINR } from "@/lib/money";
import { AdminPageHeader, DemoTag, Table, td, th } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage() {
  const users = await listCustomers();
  return (
    <div>
      <AdminPageHeader title="Customers" description={`${users.length} accounts · demo accounts use reserved example.com addresses`} />
      <Table>
        <thead>
          <tr>
            <th className={th}>Name</th>
            <th className={th}>Contact</th>
            <th className={th}>City</th>
            <th className={`${th} text-right`}>Orders</th>
            <th className={`${th} text-right`}>Spent</th>
            <th className={th}>Joined</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="hover:bg-slate-50">
              <td className={td}>
                <span className="font-semibold text-slate-900">{u.name}</span> {u.role === "admin" && <span className="badge bg-slate-900 text-white">Admin</span>} {u.is_demo ? <DemoTag /> : null}
              </td>
              <td className={`${td} text-xs text-slate-600`}>
                {u.email}
                <br />
                {u.phone}
              </td>
              <td className={`${td} text-slate-600`}>{u.city ?? "—"}</td>
              <td className={`${td} text-right tabular-nums`}>
                {u.orders > 0 ? (
                  <Link href={`/admin/orders?q=${encodeURIComponent(u.email)}`} className="font-semibold text-brand-700 hover:underline">
                    {u.orders}
                  </Link>
                ) : (
                  0
                )}
              </td>
              <td className={`${td} text-right tabular-nums`}>{formatINR(u.spent)}</td>
              <td className={`${td} text-xs text-slate-500`}>
                {formatDate(u.created_at)}
                {u.last_order && <p>Last order {formatDate(u.last_order)}</p>}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
