"use client";

import { CheckOutlined, EditOutlined } from "@ant-design/icons";
import { Card, Flex, Input, Segmented, Typography } from "antd";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { palette, tones } from "@/theme/palette";
import { updateSectionReview, useReviewState, type ReviewVerdict } from "./review-store";
import { SECTION_COMPONENTS, type ReviewSectionId } from "./sections";

export function CatalogSection({ id, children }: { id: ReviewSectionId; children: ReactNode }) {
  const t = useTranslations("UiKit.sections");
  return (
    <ReviewSection id={id} title={t(`${id}.title`)} description={t(`${id}.description`)} components={SECTION_COMPONENTS[id]}>
      {children}
    </ReviewSection>
  );
}

export function Variant({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <Flex vertical gap={8}>
      <Typography.Text type="secondary" className="text-xs">
        {label}
      </Typography.Text>
      <div>{children}</div>
    </Flex>
  );
}

interface ReviewSectionProps {
  id: string;
  title: string;
  description: string;
  components: string;
  children: ReactNode;
}

const NOTE_MAX_LENGTH = 2000;
const UNREVIEWED = "unreviewed";

export function ReviewSection({ id, title, description, components, children }: ReviewSectionProps) {
  const t = useTranslations("UiKit.review");
  const review = useReviewState()[id];
  const verdict = review?.verdict ?? null;
  const accent =
    verdict === "approved" ? tones.success.border : verdict === "changesRequested" ? tones.warning.border : palette.paper[300];

  return (
    <section id={id} className="scroll-mt-20">
      <Card
        style={{ borderColor: accent }}
        title={
          <Flex vertical gap={2} className="py-3">
            <span>{title}</span>
            <Typography.Text type="secondary" className="text-[13px] font-normal">
              {description}
            </Typography.Text>
          </Flex>
        }
        extra={
          <Typography.Text code className="hidden text-xs md:inline">
            {components}
          </Typography.Text>
        }
      >
        <div className="mb-6">{children}</div>
        <div className="rounded-lg border p-4" style={{ background: palette.paper[50], borderColor: palette.paper[200] }}>
          <Flex wrap justify="space-between" align="center" gap={12} className="mb-3">
            <Typography.Text strong>{t("heading")}</Typography.Text>
            <Segmented<ReviewVerdict | typeof UNREVIEWED>
              value={verdict ?? UNREVIEWED}
              onChange={(value) => updateSectionReview(id, { verdict: value === UNREVIEWED ? null : value })}
              options={[
                { value: UNREVIEWED, label: t("unreviewed") },
                { value: "approved", label: t("approved"), icon: <CheckOutlined /> },
                { value: "changesRequested", label: t("changesRequested"), icon: <EditOutlined /> },
              ]}
            />
          </Flex>
          <Input.TextArea
            aria-label={t("noteLabel", { section: title })}
            placeholder={t("notePlaceholder")}
            autoSize={{ minRows: 2, maxRows: 8 }}
            maxLength={NOTE_MAX_LENGTH}
            value={review?.note ?? ""}
            onChange={(event) =>
              updateSectionReview(id, {
                note: event.target.value,
                verdict: verdict ?? (event.target.value.trim() === "" ? null : "changesRequested"),
              })
            }
          />
        </div>
      </Card>
    </section>
  );
}
