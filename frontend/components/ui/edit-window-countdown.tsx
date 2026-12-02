"use client";

import { ClockCircleOutlined, LockOutlined } from "@ant-design/icons";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { parseInstant } from "@/lib/format/date";
import { tones } from "@/theme/palette";

const TICK_INTERVAL_MS = 15_000;
const MS_PER_MINUTE = 60_000;

function subscribeToClock(onTick: () => void): () => void {
  const timer = window.setInterval(onTick, TICK_INTERVAL_MS);
  return () => window.clearInterval(timer);
}

function currentTickBucket(): number {
  return Math.floor(Date.now() / TICK_INTERVAL_MS);
}

export function EditWindowCountdown({ editableUntil }: { editableUntil: string }) {
  const t = useTranslations("Record.editWindow");
  const bucket = useSyncExternalStore(subscribeToClock, currentTickBucket, () => null);

  if (bucket === null) {
    return null;
  }

  const remainingMs = parseInstant(editableUntil).getTime() - bucket * TICK_INTERVAL_MS;
  if (remainingMs <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: tones.neutral.text }}>
        <LockOutlined />
        {t("closed")}
      </span>
    );
  }

  const minutes = Math.ceil(remainingMs / MS_PER_MINUTE);
  return (
    <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: tones.info.text }}>
      <ClockCircleOutlined />
      {t("open", { minutes })}
    </span>
  );
}
