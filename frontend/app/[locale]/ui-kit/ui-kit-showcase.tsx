"use client";

import { Anchor, Col, Flex, Row } from "antd";
import { useTranslations } from "next-intl";
import { AccountMenu } from "@/components/shell/account-menu";
import { AppShell } from "@/components/shell/app-shell";
import { SideNavigation } from "@/components/shell/side-navigation";
import { PageHeader } from "@/components/ui/page-header";
import { HEADER_HEIGHT } from "@/theme/antd-theme";
import { useReviewState } from "./_review/review-store";
import { ReviewToolbar } from "./_review/review-toolbar";
import { REVIEW_SECTION_IDS } from "./_review/sections";
import {
  DataTableSection,
  DatesSection,
  FilterBarSection,
  HandoverSection,
  QuantitiesSection,
  StatusTagsSection,
} from "./_sections/data-sections";
import { AlertsSection, StatesSection } from "./_sections/feedback-sections";
import { FloorLayoutSection, FloorTilesSection, KeypadSection, LoginSection } from "./_sections/floor-sections";
import { ColorsSection, SurfacesSection, TypographySection } from "./_sections/foundation-sections";
import { ButtonsSection, DialogsSection, FormsSection } from "./_sections/input-sections";
import { PageHeaderSection, ShellSection, StatCardsSection } from "./_sections/layout-sections";

const SAMPLE_PERMISSIONS = ["fabric.", "cutting.", "sewing.", "qc.", "trims.", "hr.", "reports.", "identity."];
const ANCHOR_OFFSET = HEADER_HEIGHT + 16;

const VERDICT_MARKS = { approved: "✓", changesRequested: "✎" } as const;

export function UiKitShowcase() {
  const t = useTranslations("UiKit");
  const review = useReviewState();

  return (
    <AppShell
      navigation={<SideNavigation permissions={SAMPLE_PERMISSIONS} />}
      account={<AccountMenu displayName={t("sample.userName")} roleNames={[t("sample.roleName")]} />}
    >
      <PageHeader title={t("pageTitle")} description={t("description")} actions={<ReviewToolbar />} />
      <Row gutter={24} wrap={false}>
        <Col flex="auto" className="min-w-0">
          <Flex vertical gap={20}>
            <ColorsSection />
            <TypographySection />
            <SurfacesSection />
            <ShellSection />
            <PageHeaderSection />
            <StatCardsSection />
            <DataTableSection />
            <FilterBarSection />
            <StatusTagsSection />
            <QuantitiesSection />
            <DatesSection />
            <HandoverSection />
            <FormsSection />
            <ButtonsSection />
            <DialogsSection />
            <StatesSection />
            <AlertsSection />
            <KeypadSection />
            <FloorTilesSection />
            <FloorLayoutSection />
            <LoginSection />
          </Flex>
        </Col>
        <Col flex="220px" className="hidden xl:block">
          <Anchor
            offsetTop={ANCHOR_OFFSET}
            targetOffset={ANCHOR_OFFSET}
            items={REVIEW_SECTION_IDS.map((id) => {
              const verdict = review[id]?.verdict ?? null;
              return {
                key: id,
                href: `#${id}`,
                title: (
                  <span className="flex items-center justify-between gap-2">
                    <span>{t(`sections.${id}.title`)}</span>
                    {verdict !== null && <span aria-label={t(`review.${verdict}`)}>{VERDICT_MARKS[verdict]}</span>}
                  </span>
                ),
              };
            })}
          />
        </Col>
      </Row>
    </AppShell>
  );
}
