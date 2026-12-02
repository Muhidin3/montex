"use client";

import { Flex, Typography } from "antd";
import { useTranslations } from "next-intl";
import type { CalendarSystem } from "@/lib/format/date";
import { DateTimeText } from "./date-time-text";
import { EditWindowCountdown } from "./edit-window-countdown";
import { RecordStatusTag, type RecordStatus } from "./status-tag";

interface RecordMetaProps {
  documentNumber?: string;
  status: RecordStatus;
  authorName: string;
  submittedAt: string | null;
  editableUntil: string | null;
  version: number;
  calendar?: CalendarSystem;
}

export function RecordMeta({
  documentNumber,
  status,
  authorName,
  submittedAt,
  editableUntil,
  version,
  calendar,
}: RecordMetaProps) {
  const t = useTranslations("Record");

  return (
    <Flex wrap align="center" gap={12} className="text-[13px]">
      {documentNumber !== undefined && (
        <Typography.Text strong copyable={{ text: documentNumber }} className="tabular-nums">
          {documentNumber}
        </Typography.Text>
      )}
      <RecordStatusTag status={status} />
      <Typography.Text type="secondary">
        {submittedAt === null
          ? t("createdBy", { name: authorName })
          : t.rich("submittedBy", {
              name: authorName,
              time: () => <DateTimeText instant={submittedAt} calendar={calendar} />,
            })}
      </Typography.Text>
      <Typography.Text type="secondary" className="tabular-nums">
        {t("version", { version })}
      </Typography.Text>
      {status === "submitted" && editableUntil !== null && <EditWindowCountdown editableUntil={editableUntil} />}
    </Flex>
  );
}
