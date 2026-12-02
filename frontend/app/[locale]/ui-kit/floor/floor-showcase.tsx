"use client";

import { ClockCircleOutlined, ExceptionOutlined, SwapOutlined } from "@ant-design/icons";
import { Button, Flex, Segmented, Typography } from "antd";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { FloorShell } from "@/components/shell/floor-shell";
import { FloorActionTile } from "@/components/ui/floor-action-tile";
import { NumericKeypad } from "@/components/ui/numeric-keypad";
import { ToneTag } from "@/components/ui/status-tag";
import { useOnlineStatus } from "@/lib/hooks/use-online-status";

const HOUR_SLOTS = ["08:00", "09:00", "10:00", "11:00"];
const PIECE_DIGITS = { maxFractionDigits: 0, maxIntegerDigits: 5 };

export function FloorShowcase() {
  const t = useTranslations("UiKit.floor");
  const online = useOnlineStatus();
  const [slot, setSlot] = useState(HOUR_SLOTS[2]);
  const [pieces, setPieces] = useState("");

  return (
    <FloorShell
      title={t("title")}
      context={t("context")}
      backHref="/ui-kit"
      footer={
        <Flex vertical gap={6}>
          <Button type="primary" block size="large" disabled={!online || pieces === ""}>
            {t("submit")}
          </Button>
          {!online && (
            <Typography.Text type="danger" className="text-center text-sm">
              {t("offlineHint")}
            </Typography.Text>
          )}
        </Flex>
      }
    >
      <Flex vertical gap={20}>
        <Flex vertical gap={8}>
          <Typography.Text strong>{t("hourSlot")}</Typography.Text>
          <Segmented block size="large" value={slot} onChange={setSlot} options={HOUR_SLOTS} />
        </Flex>
        <Flex vertical gap={8}>
          <Typography.Text strong>{t("output")}</Typography.Text>
          <NumericKeypad value={pieces} onChange={setPieces} unitLabel={t("pieces")} {...PIECE_DIGITS} />
        </Flex>
        <Flex vertical gap={10}>
          <Typography.Text strong>{t("otherTasks")}</Typography.Text>
          <FloorActionTile
            href="/ui-kit/floor"
            icon={<ClockCircleOutlined />}
            title={t("tiles.hourly")}
            description={t("tiles.hourlyDescription")}
            badge={<ToneTag tone="warning">{t("tiles.missing")}</ToneTag>}
          />
          <FloorActionTile href="/ui-kit/floor" icon={<SwapOutlined />} title={t("tiles.handover")} description={t("tiles.handoverDescription")} />
          <FloorActionTile href="/ui-kit/floor" icon={<ExceptionOutlined />} title={t("tiles.defects")} description={t("tiles.defectsDescription")} />
        </Flex>
      </Flex>
    </FloorShell>
  );
}
