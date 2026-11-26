import { DemoNotice } from "@/components/store/DemoNotice";
import { SiteHeader } from "@/components/store/SiteHeader";
import { PerksStrip, SiteFooter } from "@/components/store/SiteFooter";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DemoNotice />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <PerksStrip />
      <SiteFooter />
    </>
  );
}
