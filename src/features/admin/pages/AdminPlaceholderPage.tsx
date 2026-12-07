import { Hammer } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { useAdminT, type AdminMessages } from "../i18n";
import { Card } from "../components/ui";

export default function AdminPlaceholderPage({ section }: { section: keyof AdminMessages["nav"] }) {
  const { t, fmt } = useAdminT();
  return (
    <Card className="mx-auto mt-10 max-w-xl px-8 py-14 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-cream-100 text-cocoa-700">
        <Hammer className="size-5" strokeWidth={1.75} />
      </span>
      <h1 className="mt-5 text-[24px] font-medium tracking-[-0.03em] text-cocoa-900">
        {fmt(t.placeholder.title, { section: t.nav[section] })}
      </h1>
      <p className="mx-auto mt-2 max-w-sm text-[14px] leading-relaxed text-taupe-600">
        {t.placeholder.lead}
      </p>
      <Link to="/admin" className={buttonClasses("primary", "md", "mt-7")}>
        {t.placeholder.back}
      </Link>
    </Card>
  );
}
