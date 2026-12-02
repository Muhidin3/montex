import { useTranslations } from "next-intl";
import { palette } from "@/theme/palette";

interface BrandMarkProps {
  collapsed?: boolean;
  tone: "dark" | "light";
}

export function BrandMark({ collapsed = false, tone }: BrandMarkProps) {
  const t = useTranslations("App");
  const gold = tone === "dark" ? palette.gold[400] : palette.gold[600];
  const markFill = tone === "dark" ? palette.navy[800] : palette.navy[900];

  return (
    <div className="flex items-center gap-2.5" aria-label={t("name")}>
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true" className="shrink-0">
        <rect x="0.5" y="0.5" width="29" height="29" rx="8" fill={markFill} stroke={palette.gold[500]} strokeOpacity="0.55" />
        <path
          d="M8.5 21V9.5l6.5 8 6.5-8V21"
          fill="none"
          stroke={palette.gold[400]}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!collapsed && (
        <span className="truncate text-[17px] font-semibold tracking-[0.01em]" style={{ color: gold }}>
          {t("name")}
        </span>
      )}
    </div>
  );
}
