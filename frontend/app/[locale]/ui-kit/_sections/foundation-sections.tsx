"use client";

import { Card, Col, Flex, Row, Typography } from "antd";
import { useTranslations } from "next-intl";
import { palette, tones, type ToneName } from "@/theme/palette";
import { CatalogSection, Variant } from "../_review/review-section";

const TONE_NAMES: ToneName[] = ["neutral", "info", "success", "warning", "danger", "ink", "teal"];
const PALETTE_FAMILIES = ["navy", "blue", "gold", "ink", "paper", "green", "amber", "red", "teal"] as const satisfies readonly (keyof typeof palette)[];

function Swatch({ name, value }: { name: string; value: string }) {
  return (
    <Flex vertical gap={6} className="w-[92px]">
      <div className="h-14 rounded-md border" style={{ background: value, borderColor: palette.paper[300] }} />
      <Typography.Text className="text-xs font-medium">{name}</Typography.Text>
      <Typography.Text type="secondary" className="text-xs tabular-nums">
        {value}
      </Typography.Text>
    </Flex>
  );
}

export function ColorsSection() {
  const t = useTranslations("UiKit.foundations");
  return (
    <CatalogSection id="colors">
      <Flex vertical gap={24}>
        {PALETTE_FAMILIES.map((family) => (
          <Variant key={family} label={t(`families.${family}`)}>
            <Flex wrap gap={12}>
              {Object.entries(palette[family]).map(([shade, value]) => (
                <Swatch key={shade} name={`${family}.${shade}`} value={value} />
              ))}
            </Flex>
          </Variant>
        ))}
        <Variant label={t("tones")}>
          <Flex wrap gap={12}>
            {TONE_NAMES.map((tone) => (
              <div
                key={tone}
                className="w-40 rounded-md border p-3 text-[13px]"
                style={{ background: tones[tone].background, borderColor: tones[tone].border, color: tones[tone].text }}
              >
                <div className="font-semibold">{t(`toneNames.${tone}`)}</div>
                <div className="opacity-80">{t(`toneUses.${tone}`)}</div>
              </div>
            ))}
          </Flex>
        </Variant>
      </Flex>
    </CatalogSection>
  );
}

const TYPE_SCALE = [
  { key: "pageTitle", className: "text-[22px] font-semibold" },
  { key: "sectionTitle", className: "text-[15px] font-semibold" },
  { key: "body", className: "text-sm" },
  { key: "secondary", className: "text-[13px]", secondary: true },
  { key: "caption", className: "text-xs", secondary: true },
  { key: "metric", className: "text-2xl font-semibold tabular-nums" },
] as const;

export function TypographySection() {
  const t = useTranslations("UiKit.foundations");
  return (
    <CatalogSection id="typography">
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={14}>
          <Flex vertical gap={14}>
            {TYPE_SCALE.map((item) => (
              <Flex key={item.key} align="baseline" gap={16}>
                <Typography.Text type="secondary" className="w-28 shrink-0 text-xs">
                  {t(`type.${item.key}`)}
                </Typography.Text>
                <span className={item.className} style={{ color: "secondary" in item ? palette.ink[600] : palette.ink[900] }}>
                  {item.key === "metric" ? "12,480.500" : t("type.sample")}
                </span>
              </Flex>
            ))}
          </Flex>
        </Col>
        <Col xs={24} lg={10}>
          <Flex vertical gap={14}>
            <Variant label="Inter">
              <span className="text-lg">Fabric receipt FR-2026-00015 · 0123456789</span>
            </Variant>
            <Variant label="Noto Sans Ethiopic">
              <span className="text-lg">የጨርቅ ገቢ · የስፌት መስመሮች · ጥራት ቁጥጥር</span>
            </Variant>
            <Variant label={t("type.tabular")}>
              <Flex vertical className="text-sm tabular-nums">
                <span>1,111.110</span>
                <span>9,888.990</span>
              </Flex>
            </Variant>
          </Flex>
        </Col>
      </Row>
    </CatalogSection>
  );
}

export function SurfacesSection() {
  const t = useTranslations("UiKit.foundations");
  return (
    <CatalogSection id="surfaces">
      <Flex wrap gap={16}>
        <div className="w-52 rounded-lg p-4 text-[13px]" style={{ background: palette.paper[100] }}>
          {t("surfaces.page")}
        </div>
        <Card size="small" className="w-52">
          {t("surfaces.card")}
        </Card>
        <div className="w-52 rounded-lg border p-4 text-[13px]" style={{ background: palette.paper[50], borderColor: palette.paper[200] }}>
          {t("surfaces.inset")}
        </div>
        <div className="w-52 rounded-lg p-4 text-[13px] shadow-[0_2px_6px_rgba(7,12,24,0.08),0_8px_24px_rgba(7,12,24,0.08)]" style={{ background: palette.paper[0] }}>
          {t("surfaces.elevated")}
        </div>
        <div className="w-52 rounded-lg p-4 text-[13px]" style={{ background: palette.navy[950], color: palette.paper[0] }}>
          {t("surfaces.sidebar")}
        </div>
      </Flex>
      <Typography.Paragraph type="secondary" className="mt-4 mb-0 text-[13px]">
        {t("surfaces.radii")}
      </Typography.Paragraph>
    </CatalogSection>
  );
}
