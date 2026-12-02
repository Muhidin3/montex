"use client";

import { ExclamationCircleOutlined, LockOutlined, WifiOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useTranslations } from "next-intl";
import { tones } from "@/theme/palette";
import { EmptyState } from "./empty-state";

export type ResultKind = "error" | "forbidden" | "network";

interface ResultStateProps {
  kind: ResultKind;
  onRetry?: () => void;
  reference?: string;
}

const ICONS = {
  error: <ExclamationCircleOutlined style={{ color: tones.danger.text }} />,
  forbidden: <LockOutlined />,
  network: <WifiOutlined style={{ color: tones.warning.text }} />,
} as const;

export function ResultState({ kind, onRetry, reference }: ResultStateProps) {
  const t = useTranslations("Feedback");

  return (
    <EmptyState
      icon={ICONS[kind]}
      title={t(`${kind}.title`)}
      description={
        <>
          {t(`${kind}.description`)}
          {reference !== undefined && (
            <span className="mt-2 block text-xs">{t("reference", { reference })}</span>
          )}
        </>
      }
      action={
        onRetry !== undefined && kind !== "forbidden" ? (
          <Button onClick={onRetry}>{t("retry")}</Button>
        ) : undefined
      }
    />
  );
}
