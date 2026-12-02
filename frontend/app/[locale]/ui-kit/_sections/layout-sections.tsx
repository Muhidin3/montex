"use client";

import { DownloadOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Col, Flex, Row, Typography } from "antd";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { AccountMenu } from "@/components/shell/account-menu";
import { BrandMark } from "@/components/shell/brand-mark";
import { ConnectionStatus } from "@/components/shell/connection-status";
import { LocaleSwitcher } from "@/components/shell/locale-switcher";
import { PageHeader } from "@/components/ui/page-header";
import { Quantity } from "@/components/ui/quantity";
import { RecordMeta } from "@/components/ui/record-meta";
import { StatCard } from "@/components/ui/stat-card";
import { palette } from "@/theme/palette";
import { CatalogSection, Variant } from "../_review/review-section";

const SAMPLE_EDIT_WINDOW_MS = 18 * 60_000;

export function ShellSection() {
  const t = useTranslations("UiKit");
  return (
    <CatalogSection id="shell">
      <Flex vertical gap={20}>
        <Typography.Paragraph type="secondary" className="mb-0 text-[13px]">
          {t("shell.note")}
        </Typography.Paragraph>
        <Flex wrap gap={24}>
          <Variant label={t("shell.brandDark")}>
            <div className="rounded-md px-4 py-3" style={{ background: palette.navy[950] }}>
              <BrandMark tone="dark" />
            </div>
          </Variant>
          <Variant label={t("shell.brandLight")}>
            <div className="rounded-md border px-4 py-3" style={{ borderColor: palette.paper[200] }}>
              <BrandMark tone="light" />
            </div>
          </Variant>
          <Variant label={t("shell.connection")}>
            <ConnectionStatus />
          </Variant>
          <Variant label={t("shell.language")}>
            <LocaleSwitcher />
          </Variant>
          <Variant label={t("shell.account")}>
            <AccountMenu displayName={t("sample.userName")} roleNames={[t("sample.roleName")]} />
          </Variant>
        </Flex>
      </Flex>
    </CatalogSection>
  );
}

export function PageHeaderSection() {
  const t = useTranslations("UiKit");
  const [editableUntil] = useState(() => new Date(Date.now() + SAMPLE_EDIT_WINDOW_MS).toISOString());

  return (
    <CatalogSection id="pageHeader">
      <Flex vertical gap={28}>
        <Variant label={t("pageHeader.submitted")}>
          <PageHeader
            title={t("sample.receiptTitle")}
            description={t("sample.receiptDescription")}
            meta={
              <RecordMeta
                documentNumber="FR-2026-00015"
                status="submitted"
                authorName={t("sample.userName")}
                submittedAt="2026-12-02T06:30:00Z"
                editableUntil={editableUntil}
                version={2}
              />
            }
            actions={
              <>
                <Button icon={<DownloadOutlined />}>{t("actions.export")}</Button>
                <Button type="primary" icon={<PlusOutlined />}>
                  {t("actions.addRoll")}
                </Button>
              </>
            }
          />
        </Variant>
        <Variant label={t("pageHeader.draft")}>
          <PageHeader
            title={t("sample.receiptTitle")}
            meta={<RecordMeta status="draft" authorName={t("sample.userName")} submittedAt={null} editableUntil={null} version={1} />}
            actions={<Button type="primary">{t("actions.submit")}</Button>}
          />
        </Variant>
        <Variant label={t("pageHeader.locked")}>
          <PageHeader
            title={t("sample.receiptTitle")}
            meta={
              <RecordMeta
                documentNumber="FR-2026-00014"
                status="locked"
                authorName={t("sample.userName")}
                submittedAt="2026-11-28T06:30:00Z"
                editableUntil="2026-11-28T07:00:00Z"
                version={1}
                calendar="ethiopic"
              />
            }
            actions={<Button>{t("actions.requestCorrection")}</Button>}
          />
        </Variant>
      </Flex>
    </CatalogSection>
  );
}

export function StatCardsSection() {
  const t = useTranslations("UiKit");
  return (
    <CatalogSection id="statCards">
      <Row gutter={[16, 16]}>
        <Col xs={12} lg={6}>
          <StatCard label={t("stats.declared")} value={<Quantity value="3750.000" unit="kg" />} footnote={t("stats.declaredNote")} />
        </Col>
        <Col xs={12} lg={6}>
          <StatCard label={t("stats.measured")} value={<Quantity value="3746.180" unit="kg" />} footnote={t("stats.measuredNote")} />
        </Col>
        <Col xs={12} lg={6}>
          <StatCard label={t("stats.rolls")} value={<Quantity value="150" unit="rolls" />} />
        </Col>
        <Col xs={12} lg={6}>
          <StatCard
            tone="attention"
            label={t("stats.variance")}
            value={<Quantity value="-3.820" unit="kg" />}
            footnote={t("stats.varianceNote")}
          />
        </Col>
      </Row>
    </CatalogSection>
  );
}
