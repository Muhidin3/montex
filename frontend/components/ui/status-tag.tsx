import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { tones, type ToneName } from "@/theme/palette";

export type RecordStatus =
  | "draft"
  | "submitted"
  | "locked"
  | "correctionRequested"
  | "corrected"
  | "cancelled";

export type HandoverStatus = "pending" | "confirmed" | "disputed";

const RECORD_TONES: Record<RecordStatus, ToneName> = {
  draft: "neutral",
  submitted: "info",
  locked: "ink",
  correctionRequested: "warning",
  corrected: "teal",
  cancelled: "danger",
};

const HANDOVER_TONES: Record<HandoverStatus, ToneName> = {
  pending: "warning",
  confirmed: "success",
  disputed: "danger",
};

export function ToneTag({ tone, children }: { tone: ToneName; children: ReactNode }) {
  const colors = tones[tone];
  return (
    <span
      className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-xs font-medium"
      style={{ color: colors.text, background: colors.background, borderColor: colors.border }}
    >
      <span aria-hidden="true" className="inline-block size-1.5 rounded-full" style={{ background: colors.text }} />
      {children}
    </span>
  );
}

export function RecordStatusTag({ status }: { status: RecordStatus }) {
  const t = useTranslations("Status.record");
  return <ToneTag tone={RECORD_TONES[status]}>{t(status)}</ToneTag>;
}

export function HandoverStatusTag({ status }: { status: HandoverStatus }) {
  const t = useTranslations("Status.handover");
  return <ToneTag tone={HANDOVER_TONES[status]}>{t(status)}</ToneTag>;
}
