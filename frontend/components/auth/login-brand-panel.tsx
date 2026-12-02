import { useTranslations } from "next-intl";
import { palette } from "@/theme/palette";

const PANEL_CLIP_ID = "login-panel-curve";
const WEAVE_CELL = 14;
const WEAVE_STRAND = 10;
const SCENE_WIDTH = 600;
const SCENE_HEIGHT = 800;
const GOLD_ROW = 32;
const GOLD_COLUMNS = Array.from({ length: Math.ceil(SCENE_WIDTH / WEAVE_CELL) + 1 }, (_, column) => column);

function CurveClipPath() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <clipPath id={PANEL_CLIP_ID} clipPathUnits="objectBoundingBox">
        <path d="M0.062 0 C0.018 0.26 0 0.52 0.03 0.76 C0.04 0.86 0.033 0.94 0 1 L1 1 L1 0 Z" />
      </clipPath>
    </svg>
  );
}

function WovenBackdrop() {
  const inset = (WEAVE_CELL - WEAVE_STRAND) / 2;
  const tile = WEAVE_CELL * 2;
  const goldY = GOLD_ROW * WEAVE_CELL + inset;

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id="login-weave" width={tile} height={tile} patternUnits="userSpaceOnUse">
          <rect width={tile} height={tile} fill={palette.navy[950]} />
          <rect x="0" y={inset} width={tile} height={WEAVE_STRAND} rx="3" fill={palette.navy[800]} />
          <rect x="0" y={WEAVE_CELL + inset} width={tile} height={WEAVE_STRAND} rx="3" fill={palette.navy[800]} />
          <rect x={inset} y="0" width={WEAVE_STRAND} height={tile} rx="3" fill={palette.navy[700]} />
          <rect x={WEAVE_CELL + inset} y="0" width={WEAVE_STRAND} height={tile} rx="3" fill={palette.navy[700]} />
          <rect x={WEAVE_CELL - 1} y={inset} width={WEAVE_CELL + 2} height={WEAVE_STRAND} rx="3" fill={palette.navy[800]} />
          <rect x="-1" y={WEAVE_CELL + inset} width={WEAVE_CELL + 2} height={WEAVE_STRAND} rx="3" fill={palette.navy[800]} />
          <rect x={tile - 1} y={WEAVE_CELL + inset} width="2" height={WEAVE_STRAND} fill={palette.navy[800]} />
        </pattern>
        <radialGradient id="login-weave-fade" cx="0.62" cy="0.7" r="0.62">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="login-weave-mask">
          <rect width={SCENE_WIDTH} height={SCENE_HEIGHT} fill="url(#login-weave-fade)" />
        </mask>
        <radialGradient id="login-glow" cx="0.62" cy="0.68" r="0.5">
          <stop offset="0" stopColor={palette.blue[500]} stopOpacity="0.18" />
          <stop offset="1" stopColor={palette.blue[500]} stopOpacity="0" />
        </radialGradient>
      </defs>

      <g mask="url(#login-weave-mask)">
        <rect width={SCENE_WIDTH} height={SCENE_HEIGHT} fill="url(#login-weave)" />
        <rect x="0" y={goldY} width={SCENE_WIDTH} height={WEAVE_STRAND} rx="3" fill={palette.gold[500]} fillOpacity="0.22" />
        {GOLD_COLUMNS.filter((column) => (column + GOLD_ROW) % 2 === 1).map((column) => (
          <g key={column}>
            <rect
              x={column * WEAVE_CELL - 1}
              y={goldY}
              width={WEAVE_CELL + 2}
              height={WEAVE_STRAND}
              rx="3"
              fill={palette.gold[500]}
            />
            <rect x={column * WEAVE_CELL + 1} y={goldY + 1.5} width={WEAVE_CELL - 2} height="2" rx="1" fill={palette.gold[300]} fillOpacity="0.7" />
          </g>
        ))}
      </g>
      <rect width={SCENE_WIDTH} height={SCENE_HEIGHT} fill="url(#login-glow)" />
    </svg>
  );
}

function CareSymbols() {
  const stroke = palette.navy[800];
  return (
    <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(0 0)">
        <path d="M1 7 C3.5 4 6 4 8.5 7 C11 10 13.5 10 16 7 C18.5 4 21 4 23 7" />
        <path d="M1 7 L4 21 H20 L23 7" />
        <text x="12" y="18" textAnchor="middle" fontSize="7" fontWeight="700" fill={stroke} stroke="none">
          30
        </text>
      </g>
      <g transform="translate(34 0)">
        <path d="M12 2 L23 21 H1 Z" />
        <path d="M5 6 L19 21 M19 6 L5 21" />
      </g>
      <g transform="translate(68 0)">
        <path d="M2 20 H22 L20 10 H9 C5 10 2 14 2 20 Z" />
        <path d="M9 10 V6 H19" />
        <circle cx="13" cy="15.5" r="1.2" fill={stroke} stroke="none" />
      </g>
      <g transform="translate(102 0)">
        <rect x="1" y="1" width="21" height="21" rx="2" />
        <circle cx="11.5" cy="11.5" r="7" />
        <circle cx="11.5" cy="11.5" r="1.2" fill={stroke} stroke="none" />
      </g>
      <g transform="translate(136 0)">
        <circle cx="11.5" cy="11.5" r="10" />
        <text x="11.5" y="15.5" textAnchor="middle" fontSize="11" fontWeight="700" fill={stroke} stroke="none">
          P
        </text>
      </g>
    </g>
  );
}

function GarmentLabels() {
  const t = useTranslations("Login.labels");
  const gold = palette.gold[400];

  return (
    <figure className="relative mx-auto w-full max-w-[460px]" aria-label={t("description")}>
      <svg aria-hidden="true" viewBox="0 0 440 330" className="h-auto w-full overflow-visible">
        <defs>
          <pattern id="login-label-rib" width="4" height="3" patternUnits="userSpaceOnUse">
            <rect width="4" height="1" fill="#fff" fillOpacity="0.035" />
          </pattern>
          <filter id="login-label-shadow" x="-20%" y="-20%" width="140%" height="160%">
            <feDropShadow dx="0" dy="18" stdDeviation="18" floodColor="#000" floodOpacity="0.5" />
          </filter>
        </defs>

        <g transform="rotate(7 300 220)" filter="url(#login-label-shadow)">
          <rect x="196" y="128" width="200" height="170" rx="4" fill={palette.paper[50]} />
          <path d="M206 140 H386" stroke={palette.ink[400]} strokeDasharray="4 3" />
          <g transform="translate(212 196)">
            <CareSymbols />
          </g>
          <text x="212" y="254" fontSize="12" fontWeight="600" fill={palette.navy[900]}>
            {t("composition")}
          </text>
          <text x="212" y="274" fontSize="11" fill={palette.ink[600]}>
            {t("origin")}
          </text>
          <rect x="350" y="242" width="30" height="30" rx="4" fill="none" stroke={palette.navy[800]} strokeWidth="1.5" />
          <text x="365" y="262" textAnchor="middle" fontSize="14" fontWeight="700" fill={palette.navy[900]}>
            M
          </text>
        </g>

        <g transform="rotate(-5 210 110)" filter="url(#login-label-shadow)">
          <rect x="30" y="44" width="340" height="132" rx="6" fill={palette.navy[900]} />
          <rect x="30" y="44" width="340" height="132" rx="6" fill="url(#login-label-rib)" />
          <rect x="30" y="44" width="340" height="132" rx="6" fill="none" stroke={gold} strokeOpacity="0.35" />
          <rect x="30" y="44" width="18" height="132" rx="6" fill={palette.navy[950]} fillOpacity="0.7" />
          <rect x="352" y="44" width="18" height="132" rx="6" fill={palette.navy[950]} fillOpacity="0.7" />
          <path d="M60 54 V166 M340 54 V166" stroke={palette.paper[0]} strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="5 4" />

          <rect x="82" y="84" width="52" height="52" rx="12" fill={palette.navy[800]} stroke={gold} strokeOpacity="0.6" />
          <path d="M96 124 V97 l12 15 12 -15 V124" fill="none" stroke={gold} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />

          <text x="152" y="116" fontSize="34" fontWeight="600" letterSpacing="6" fill={gold}>
            MONTEX
          </text>
          <text x="154" y="142" fontSize="12" letterSpacing="1.5" fill={palette.ink[400]}>
            {t("subline")}
          </text>
        </g>
      </svg>
    </figure>
  );
}

export function LoginBrandPanel() {
  const t = useTranslations("Login");
  return (
    <aside
      className="relative hidden w-[54%] max-w-[940px] overflow-hidden lg:block"
      style={{ background: palette.navy[950], clipPath: `url(#${PANEL_CLIP_ID})` }}
    >
      <CurveClipPath />
      <WovenBackdrop />
      <div className="relative flex h-full flex-col justify-center py-14 pe-10 ps-20 xl:pe-16 xl:ps-28">
        <div className="text-[15px] font-semibold" style={{ color: palette.gold[400] }}>
          {t("eyebrow")}
        </div>
        <p className="mt-3 max-w-lg text-[34px] font-semibold leading-[1.15] tracking-tight" style={{ color: palette.paper[0] }}>
          {t.rich("tagline", {
            accent: (chunks) => <span style={{ color: palette.gold[300] }}>{chunks}</span>,
          })}
        </p>
        <div className="mt-14">
          <GarmentLabels />
        </div>
      </div>
    </aside>
  );
}
