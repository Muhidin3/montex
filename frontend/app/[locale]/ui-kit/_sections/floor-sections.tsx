"use client";

import { ClockCircleOutlined, ExceptionOutlined, SwapOutlined } from "@ant-design/icons";
import { Col, ConfigProvider, Flex, Row, Typography } from "antd";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { FloorActionTile } from "@/components/ui/floor-action-tile";
import { NumericKeypad } from "@/components/ui/numeric-keypad";
import { ToneTag } from "@/components/ui/status-tag";
import { floorTheme } from "@/theme/antd-theme";
import { palette } from "@/theme/palette";
import { CatalogSection, Variant } from "../_review/review-section";

const PIECE_DIGITS = { maxFractionDigits: 0, maxIntegerDigits: 5 };
const WEIGHT_DIGITS = { maxFractionDigits: 3, maxIntegerDigits: 4 };
const FLOOR_FRAME_HEIGHT = 900;

export function KeypadSection() {
  const t = useTranslations("UiKit");
  const [pieces, setPieces] = useState("");
  const [weight, setWeight] = useState("");

  return (
    <CatalogSection id="keypad">
      <ConfigProvider theme={floorTheme} componentSize="large">
        <Row gutter={[24, 24]}>
          <Col xs={24} md={12}>
            <Variant label={t("keypad.pieces")}>
              <NumericKeypad value={pieces} onChange={setPieces} unitLabel={t("floor.pieces")} {...PIECE_DIGITS} />
            </Variant>
          </Col>
          <Col xs={24} md={12}>
            <Variant label={t("keypad.weight")}>
              <NumericKeypad value={weight} onChange={setWeight} unitLabel="kg" {...WEIGHT_DIGITS} />
            </Variant>
          </Col>
        </Row>
      </ConfigProvider>
    </CatalogSection>
  );
}

export function FloorTilesSection() {
  const t = useTranslations("UiKit.floor");
  return (
    <CatalogSection id="floorTiles">
      <Flex vertical gap={10} className="max-w-xl">
        <FloorActionTile
          href="/ui-kit"
          icon={<ClockCircleOutlined />}
          title={t("tiles.hourly")}
          description={t("tiles.hourlyDescription")}
          badge={<ToneTag tone="warning">{t("tiles.missing")}</ToneTag>}
        />
        <FloorActionTile href="/ui-kit" icon={<SwapOutlined />} title={t("tiles.handover")} description={t("tiles.handoverDescription")} />
        <FloorActionTile href="/ui-kit" icon={<ExceptionOutlined />} title={t("tiles.defects")} description={t("tiles.defectsDescription")} />
      </Flex>
    </CatalogSection>
  );
}

export function FloorLayoutSection() {
  const t = useTranslations("UiKit");
  const locale = useLocale();
  return (
    <CatalogSection id="floorLayout">
      <iframe
        src={`/${locale}/ui-kit/floor`}
        title={t("floor.frameTitle")}
        className="block w-full max-w-[820px] rounded-lg border"
        style={{ height: FLOOR_FRAME_HEIGHT, borderColor: palette.paper[300] }}
      />
    </CatalogSection>
  );
}

export function LoginSection() {
  const t = useTranslations("UiKit");
  return (
    <CatalogSection id="login">
      <div className="rounded-lg px-4 py-10" style={{ background: palette.paper[100] }}>
        <div className="mx-auto w-full max-w-[400px]">
          <LoginForm autoFocus={false} />
        </div>
      </div>
      <Typography.Paragraph type="secondary" className="mb-0 mt-3 text-[13px]">
        {t("login.note")}
      </Typography.Paragraph>
    </CatalogSection>
  );
}
