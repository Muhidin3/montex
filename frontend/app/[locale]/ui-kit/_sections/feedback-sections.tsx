"use client";

import { InboxOutlined } from "@ant-design/icons";
import { Alert, Card, Col, Flex, Row } from "antd";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/ui/empty-state";
import { ResultState } from "@/components/ui/result-state";
import { CatalogSection } from "../_review/review-section";

const NO_OP = () => undefined;

export function StatesSection() {
  const t = useTranslations("UiKit");
  return (
    <CatalogSection id="states">
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12} xl={6}>
          <Card className="h-full">
            <EmptyState icon={<InboxOutlined />} title={t("empty.title")} description={t("empty.description")} />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="h-full">
            <ResultState kind="error" onRetry={NO_OP} reference="req_7f3a91" />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="h-full">
            <ResultState kind="forbidden" />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="h-full">
            <ResultState kind="network" onRetry={NO_OP} />
          </Card>
        </Col>
      </Row>
    </CatalogSection>
  );
}

export function AlertsSection() {
  const t = useTranslations("UiKit.alerts");
  return (
    <CatalogSection id="alerts">
      <Flex vertical gap={12}>
        <Alert type="info" showIcon title={t("info")} />
        <Alert type="success" showIcon title={t("success")} />
        <Alert type="warning" showIcon title={t("warningTitle")} description={t("warningBody")} />
        <Alert type="error" showIcon title={t("error")} />
        <Alert type="error" banner title={t("banner")} />
      </Flex>
    </CatalogSection>
  );
}
