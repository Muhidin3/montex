"use client";

import { CopyOutlined, DeleteOutlined } from "@ant-design/icons";
import { App, Button, Flex, Popconfirm, Progress, Typography } from "antd";
import { useTranslations } from "next-intl";
import { clearReview, useReviewState } from "./review-store";
import { REVIEW_SECTION_IDS } from "./sections";

export function ReviewToolbar() {
  const t = useTranslations("UiKit");
  const { message } = App.useApp();
  const state = useReviewState();

  const reviewed = REVIEW_SECTION_IDS.filter((id) => (state[id]?.verdict ?? null) !== null).length;
  const changes = REVIEW_SECTION_IDS.filter((id) => state[id]?.verdict === "changesRequested").length;
  const percent = Math.round((reviewed / REVIEW_SECTION_IDS.length) * 100);

  function buildReport(): string {
    const lines = [`# ${t("review.reportTitle")}`, ""];
    for (const id of REVIEW_SECTION_IDS) {
      const review = state[id];
      const note = review?.note.trim() ?? "";
      if (review === undefined || (review.verdict === null && note === "")) {
        continue;
      }
      const verdictLabel =
        review.verdict === "approved"
          ? t("review.approved")
          : review.verdict === "changesRequested"
            ? t("review.changesRequested")
            : t("review.unreviewed");
      lines.push(`## ${t(`sections.${id}.title`)} — ${verdictLabel}`);
      if (note !== "") {
        lines.push(note);
      }
      lines.push("");
    }
    return lines.join("\n").trim();
  }

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(buildReport());
      message.success(t("review.copied"));
    } catch {
      message.error(t("review.copyFailed"));
    }
  }

  return (
    <Flex wrap align="center" gap={16}>
      <Flex vertical gap={0} className="min-w-44">
        <Typography.Text className="text-[13px]">
          {t("review.progress", { reviewed, total: REVIEW_SECTION_IDS.length })}
        </Typography.Text>
        <Progress percent={percent} showInfo={false} size="small" />
        <Typography.Text type="secondary" className="text-xs">
          {t("review.changesCount", { count: changes })}
        </Typography.Text>
      </Flex>
      <Popconfirm
        title={t("review.clearConfirm")}
        okText={t("review.clear")}
        cancelText={t("review.keep")}
        okButtonProps={{ danger: true }}
        onConfirm={clearReview}
      >
        <Button icon={<DeleteOutlined />} disabled={reviewed === 0}>
          {t("review.clear")}
        </Button>
      </Popconfirm>
      <Button type="primary" icon={<CopyOutlined />} disabled={reviewed === 0} onClick={() => void copyReport()}>
        {t("review.copy")}
      </Button>
    </Flex>
  );
}
