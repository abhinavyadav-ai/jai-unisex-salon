import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function SalonBreadcrumb({
  items,
  variant = "light",
}: {
  items: Array<{ label: string; href?: string }>;
  variant?: "light" | "compact";
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={
        variant === "compact"
          ? "flex flex-wrap items-center gap-1 text-[11px] font-semibold text-[#8A8A8A]"
          : "px-5 py-2 flex flex-wrap items-center gap-1 text-[11px] font-semibold text-[#8A8A8A]"
      }
    >
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1">
            {idx > 0 && <ChevronRight className="w-3 h-3 text-[#8A8A8A]/70 shrink-0" />}
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="hover:text-[#F96D24] transition-colors"
              >
                {item.label}
              </Link>
            ) : (
              <span className="text-[#141414] font-bold truncate max-w-[180px]">
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
