"use client";

import { Alert } from "antd";
import { useTranslations } from "next-intl";
import { useOnlineStatus } from "@/lib/hooks/use-online-status";
import { tones } from "@/theme/palette";

export function ConnectionStatus() {
  const t = useTranslations("Shell.connection");
  const online = useOnlineStatus();
  const tone = online ? tones.success : tones.danger;

  return (
    <span role="status" className="inline-flex items-center gap-1.5 text-[13px]" style={{ color: tone.text }}>
      <span aria-hidden="true" className="inline-block size-2 rounded-full" style={{ background: tone.text }} />
      <span className="hidden sm:inline">{online ? t("online") : t("offline")}</span>
    </span>
  );
}

export function OfflineBanner() {
  const t = useTranslations("Shell.connection");
  const online = useOnlineStatus();
  if (online) {
    return null;
  }
  return <Alert type="error" banner title={t("offlineBanner")} />;
}
