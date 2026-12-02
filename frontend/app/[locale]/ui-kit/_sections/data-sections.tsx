"use client";

import { SearchOutlined } from "@ant-design/icons";
import { Button, Col, DatePicker, Flex, Input, Row, Select, Tabs, Typography, type TableColumnsType } from "antd";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { DataTable, DEFAULT_PAGE_SIZE, type PageSize } from "@/components/ui/data-table";
import { DateTimeText } from "@/components/ui/date-time-text";
import { FilterBar } from "@/components/ui/filter-bar";
import { HandoverCounts } from "@/components/ui/handover-counts";
import { Quantity, type QuantityUnit } from "@/components/ui/quantity";
import { HandoverStatusTag, RecordStatusTag, ToneTag, type RecordStatus } from "@/components/ui/status-tag";
import { CatalogSection, Variant } from "../_review/review-section";

interface SampleRoll {
  rollNumber: string;
  colorCode: string;
  weightKg: string;
  lengthM: string;
  status: RecordStatus;
  receivedAt: string;
}

const SAMPLE_ROLLS: SampleRoll[] = [
  { rollNumber: "R-0142", colorCode: "1045", weightKg: "24.350", lengthM: "61.20", status: "locked", receivedAt: "2026-11-28T06:40:00Z" },
  { rollNumber: "R-0143", colorCode: "1045", weightKg: "23.980", lengthM: "60.10", status: "submitted", receivedAt: "2026-11-28T06:42:00Z" },
  { rollNumber: "R-0144", colorCode: "2210", weightKg: "25.100", lengthM: "63.75", status: "correctionRequested", receivedAt: "2026-11-28T06:47:00Z" },
  { rollNumber: "R-0145", colorCode: "2210", weightKg: "1250.000", lengthM: "3120.00", status: "draft", receivedAt: "2026-11-29T07:05:00Z" },
  { rollNumber: "R-0146", colorCode: "3318", weightKg: "22.700", lengthM: "57.30", status: "cancelled", receivedAt: "2026-11-29T07:11:00Z" },
  { rollNumber: "R-0147", colorCode: "3318", weightKg: "23.050", lengthM: "58.40", status: "corrected", receivedAt: "2026-11-29T07:15:00Z" },
];

const RECORD_STATUSES: RecordStatus[] = ["draft", "submitted", "locked", "correctionRequested", "corrected", "cancelled"];
const SAMPLE_TOTAL = 137;
const NO_OP = () => undefined;

function useRollColumns(): TableColumnsType<SampleRoll> {
  const t = useTranslations("UiKit");
  return [
    { title: t("columns.roll"), dataIndex: "rollNumber", fixed: "left", render: (value: string) => <Typography.Text strong>{value}</Typography.Text> },
    { title: t("columns.fabric"), key: "fabric", render: () => t("sample.fabric") },
    { title: t("columns.color"), dataIndex: "colorCode", className: "tabular-nums" },
    { title: t("columns.weight"), dataIndex: "weightKg", align: "right", render: (value: string) => <Quantity value={value} unit="kg" /> },
    { title: t("columns.length"), dataIndex: "lengthM", align: "right", render: (value: string) => <Quantity value={value} unit="m" /> },
    { title: t("columns.received"), dataIndex: "receivedAt", render: (value: string) => <DateTimeText instant={value} /> },
    { title: t("columns.status"), dataIndex: "status", render: (value: RecordStatus) => <RecordStatusTag status={value} /> },
  ];
}

export function DataTableSection() {
  const t = useTranslations("UiKit");
  const columns = useRollColumns();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize>(DEFAULT_PAGE_SIZE);

  return (
    <CatalogSection id="dataTable">
      <Tabs
        items={[
          {
            key: "cursor",
            label: t("table.cursor"),
            children: (
              <DataTable<SampleRoll>
                rows={SAMPLE_ROLLS}
                rowKey="rollNumber"
                columns={columns}
                pagination={{ kind: "cursor", hasPrevious: false, hasNext: true, onPrevious: NO_OP, onNext: NO_OP }}
              />
            ),
          },
          {
            key: "offset",
            label: t("table.offset"),
            children: (
              <DataTable<SampleRoll>
                rows={SAMPLE_ROLLS}
                rowKey="rollNumber"
                columns={columns}
                rowSelection={{ type: "checkbox" }}
                pagination={{
                  kind: "offset",
                  page,
                  pageSize,
                  total: SAMPLE_TOTAL,
                  onChange: (nextPage, nextPageSize) => {
                    setPage(nextPage);
                    setPageSize(nextPageSize);
                  },
                }}
              />
            ),
          },
          {
            key: "empty",
            label: t("table.empty"),
            children: (
              <DataTable<SampleRoll>
                rows={[]}
                rowKey="rollNumber"
                columns={columns}
                empty={{
                  title: t("empty.title"),
                  description: t("empty.description"),
                  action: <Button type="primary">{t("actions.addRoll")}</Button>,
                }}
              />
            ),
          },
          {
            key: "error",
            label: t("table.error"),
            children: (
              <DataTable<SampleRoll> rows={[]} rowKey="rollNumber" columns={columns} error={{ onRetry: NO_OP, reference: "req_7f3a91" }} />
            ),
          },
          {
            key: "loading",
            label: t("table.loading"),
            children: <DataTable<SampleRoll> rows={SAMPLE_ROLLS.slice(0, 2)} rowKey="rollNumber" columns={columns} loading />,
          },
        ]}
      />
    </CatalogSection>
  );
}

export function FilterBarSection() {
  const t = useTranslations("UiKit");
  return (
    <CatalogSection id="filterBar">
      <FilterBar
        onReset={NO_OP}
        actions={<Typography.Text type="secondary">{t("sample.selection")}</Typography.Text>}
      >
        <Input prefix={<SearchOutlined />} placeholder={t("filters.search")} className="w-56" allowClear />
        <Select
          placeholder={t("filters.status")}
          className="w-48"
          allowClear
          options={RECORD_STATUSES.map((value) => ({ value, label: <RecordStatusTag status={value} /> }))}
        />
        <DatePicker.RangePicker />
      </FilterBar>
    </CatalogSection>
  );
}

export function StatusTagsSection() {
  const t = useTranslations("UiKit");
  return (
    <CatalogSection id="statusTags">
      <Flex vertical gap={20}>
        <Variant label={t("tags.record")}>
          <Flex wrap gap={8}>
            {RECORD_STATUSES.map((status) => (
              <RecordStatusTag key={status} status={status} />
            ))}
          </Flex>
        </Variant>
        <Variant label={t("tags.handover")}>
          <Flex wrap gap={8}>
            <HandoverStatusTag status="pending" />
            <HandoverStatusTag status="confirmed" />
            <HandoverStatusTag status="disputed" />
          </Flex>
        </Variant>
        <Variant label={t("tags.free")}>
          <Flex wrap gap={8}>
            <ToneTag tone="warning">{t("floor.tiles.missing")}</ToneTag>
            <ToneTag tone="teal">{t("tags.bGrade")}</ToneTag>
            <ToneTag tone="info">{t("tags.inProgress")}</ToneTag>
          </Flex>
        </Variant>
      </Flex>
    </CatalogSection>
  );
}

const QUANTITY_SAMPLES: { value: string; unit: QuantityUnit }[] = [
  { value: "24.350", unit: "kg" },
  { value: "3120.00", unit: "m" },
  { value: "1200", unit: "pcs" },
  { value: "150", unit: "rolls" },
  { value: "48", unit: "bundles" },
  { value: "25", unit: "cartons" },
  { value: "412560.00", unit: "etb" },
  { value: "0.8250", unit: "minutes" },
  { value: "-3.820", unit: "kg" },
  { value: "0", unit: "pcs" },
];

export function QuantitiesSection() {
  const t = useTranslations("UiKit");
  return (
    <CatalogSection id="quantities">
      <Flex vertical gap={20}>
        <Variant label={t("quantities.regular")}>
          <Flex wrap gap={24}>
            {QUANTITY_SAMPLES.map((sample) => (
              <Quantity key={`${sample.value}-${sample.unit}`} value={sample.value} unit={sample.unit} />
            ))}
          </Flex>
        </Variant>
        <Variant label={t("quantities.emphasis")}>
          <Flex wrap gap={24}>
            <Quantity value="3746.180" unit="kg" emphasis />
            <Quantity value="12480" unit="pcs" emphasis />
            <Quantity value="1250000.00" unit="etb" emphasis />
          </Flex>
        </Variant>
      </Flex>
    </CatalogSection>
  );
}

const SAMPLE_INSTANT = "2026-12-02T06:30:00Z";
const SAMPLE_BUSINESS_DATE = "2026-12-02";

export function DatesSection() {
  const t = useTranslations("UiKit");
  return (
    <CatalogSection id="dates">
      <Row gutter={[24, 16]}>
        {(["gregorian", "ethiopic"] as const).map((calendar) => (
          <Col key={calendar} xs={24} md={12}>
            <Variant label={t(`dates.${calendar}`)}>
              <Flex vertical gap={6}>
                <span>
                  <DateTimeText businessDate={SAMPLE_BUSINESS_DATE} calendar={calendar} />
                </span>
                <span>
                  <DateTimeText instant={SAMPLE_INSTANT} calendar={calendar} />
                </span>
                <span>
                  <DateTimeText instant={SAMPLE_INSTANT} calendar={calendar} style="time" />
                </span>
              </Flex>
            </Variant>
          </Col>
        ))}
      </Row>
      <Typography.Paragraph type="secondary" className="mb-0 mt-4 text-[13px]">
        {t("dates.note")}
      </Typography.Paragraph>
    </CatalogSection>
  );
}

export function HandoverSection() {
  const t = useTranslations("UiKit");
  return (
    <CatalogSection id="handover">
      <Row gutter={[24, 24]}>
        <Col xs={24} md={8}>
          <Variant label={<HandoverStatusTag status="pending" />}>
            <HandoverCounts sent="1200" received={null} variance={null} unit="pcs" />
          </Variant>
        </Col>
        <Col xs={24} md={8}>
          <Variant label={<HandoverStatusTag status="confirmed" />}>
            <HandoverCounts sent="1200" received="1200" variance="0" unit="pcs" />
          </Variant>
        </Col>
        <Col xs={24} md={8}>
          <Variant label={<HandoverStatusTag status="disputed" />}>
            <HandoverCounts sent="96.400" received="95.850" variance="-0.550" unit="kg" />
          </Variant>
        </Col>
      </Row>
      <Typography.Paragraph type="secondary" className="mb-0 mt-4 text-[13px]">
        {t("handover.note")}
      </Typography.Paragraph>
    </CatalogSection>
  );
}
