"use client";

import { Flex, Typography } from "antd";
import { useTranslations } from "next-intl";
import { decimalSign } from "@/lib/format/decimal";
import { tones } from "@/theme/palette";
import { Quantity, type QuantityUnit } from "./quantity";

interface HandoverCountsProps {
  sent: string;
  received: string | null;
  variance: string | null;
  unit: QuantityUnit;
}

export function HandoverCounts({ sent, received, variance, unit }: HandoverCountsProps) {
  const t = useTranslations("Handover");
  const hasVariance = variance !== null && decimalSign(variance) !== 0;

  return (
    <Flex wrap gap={24} align="flex-end">
      <Flex vertical gap={2}>
        <Typography.Text type="secondary" className="text-xs">
          {t("sent")}
        </Typography.Text>
        <Quantity value={sent} unit={unit} emphasis />
      </Flex>
      <Flex vertical gap={2}>
        <Typography.Text type="secondary" className="text-xs">
          {t("received")}
        </Typography.Text>
        {received === null ? (
          <Typography.Text type="secondary">{t("awaiting")}</Typography.Text>
        ) : (
          <Quantity value={received} unit={unit} emphasis />
        )}
      </Flex>
      {variance !== null && (
        <Flex vertical gap={2}>
          <Typography.Text type="secondary" className="text-xs">
            {t("variance")}
          </Typography.Text>
          <span style={{ color: hasVariance ? tones.danger.text : tones.success.text }}>
            <Quantity value={variance} unit={unit} emphasis />
          </span>
        </Flex>
      )}
    </Flex>
  );
}
