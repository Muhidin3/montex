import { useTranslations } from "next-intl";
import { BrandMark } from "@/components/shell/brand-mark";
import { palette } from "@/theme/palette";

const STAGES = ["fabric", "cutting", "sewing", "quality", "packing"] as const;

const BODICE_PATH = "M300 172 C335 170 360 150 370 110 L500 136 C486 180 490 232 522 262 L536 472 C460 482 380 484 300 482 Z";
const SLEEVE_PATH = "M86 650 C122 566 152 512 192 510 C232 512 262 566 298 650 L278 712 L106 712 Z";

function PatternIllustration() {
  const line = palette.paper[0];
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 600 800"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id="login-mat-minor" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0H0V16" fill="none" stroke={line} strokeOpacity="0.035" strokeWidth="1" />
        </pattern>
        <pattern id="login-mat-major" width="80" height="80" patternUnits="userSpaceOnUse">
          <rect width="80" height="80" fill="url(#login-mat-minor)" />
          <path d="M80 0H0V80" fill="none" stroke={line} strokeOpacity="0.07" strokeWidth="1" />
        </pattern>
        <marker id="login-grain" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 1 L9 5 L0 9" fill="none" stroke={line} strokeOpacity="0.4" strokeWidth="1.2" />
        </marker>
      </defs>

      <rect width="600" height="800" fill="url(#login-mat-major)" />

      <g fill="none" stroke={line} strokeLinecap="round" strokeLinejoin="round">
        <path d={BODICE_PATH} strokeOpacity="0.28" strokeWidth="1.4" />
        <path d={BODICE_PATH} strokeOpacity="0.16" strokeWidth="1" strokeDasharray="5 6" transform="translate(418 296) scale(0.92) translate(-418 -296)" />
        <path d="M300 160 V494" strokeOpacity="0.22" strokeDasharray="14 5 2 5" />
        <path d="M418 220 V420" strokeOpacity="0.4" strokeWidth="1.2" markerStart="url(#login-grain)" markerEnd="url(#login-grain)" />
        <path d="M488 202 l12 -4 M524 360 l12 0 M418 476 l0 12" strokeOpacity="0.4" strokeWidth="1.4" />

        <g transform="translate(-30 -90) rotate(-8 192 610)">
          <path d={SLEEVE_PATH} strokeOpacity="0.24" strokeWidth="1.4" />
          <path d={SLEEVE_PATH} strokeOpacity="0.14" strokeWidth="1" strokeDasharray="5 6" transform="translate(192 620) scale(0.9) translate(-192 -620)" />
          <path d="M192 560 V690" strokeOpacity="0.36" strokeWidth="1.2" markerStart="url(#login-grain)" markerEnd="url(#login-grain)" />
          <path d="M150 548 l-10 -6 M234 548 l10 -6" strokeOpacity="0.36" strokeWidth="1.4" />
        </g>

        <circle cx="560" cy="110" r="26" strokeOpacity="0.12" />
        <circle cx="560" cy="110" r="3" strokeOpacity="0.2" />
      </g>

      <path
        d="M-20 548 C 90 500 170 580 300 536 S 470 470 640 512"
        fill="none"
        stroke={palette.gold[400]}
        strokeOpacity="0.75"
        strokeWidth="1.6"
        strokeDasharray="7 6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LoginBrandPanel() {
  const t = useTranslations("Login");
  return (
    <aside
      className="relative m-3 hidden w-[46%] max-w-[680px] flex-col justify-between overflow-hidden rounded-[28px] p-10 lg:flex xl:p-12"
      style={{ background: palette.navy[950] }}
    >
      <PatternIllustration />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: `linear-gradient(180deg, transparent 55%, ${palette.navy[950]} 88%)` }}
      />
      <div className="relative">
        <BrandMark tone="dark" />
      </div>
      <div className="relative">
        <p className="max-w-md text-[30px] font-semibold leading-[1.2] tracking-tight" style={{ color: palette.paper[0] }}>
          {t("tagline")}
        </p>
        <ol className="mt-8 flex flex-wrap items-center gap-x-1.5 gap-y-2 text-[13px]" aria-label={t("stagesLabel")}>
          {STAGES.map((stage, index) => (
            <li key={stage} className="flex items-center gap-1.5">
              <span
                className="rounded-full border px-3 py-1"
                style={{ borderColor: palette.navy[700], color: palette.ink[400], background: palette.navy[900] }}
              >
                {t(`stages.${stage}`)}
              </span>
              {index < STAGES.length - 1 && (
                <span aria-hidden="true" className="w-3 border-t border-dashed" style={{ borderColor: palette.ink[600] }} />
              )}
            </li>
          ))}
        </ol>
        <p className="mt-10 text-[13px]" style={{ color: palette.ink[500] }}>
          {t("footer")}
        </p>
      </div>
    </aside>
  );
}
