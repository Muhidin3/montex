"use client";

import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import { Button, Flex, Table, type TableProps } from "antd";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { EmptyState } from "./empty-state";
import { ResultState } from "./result-state";

export const PAGE_SIZE_OPTIONS = [25, 50, 100] as const;
export type PageSize = (typeof PAGE_SIZE_OPTIONS)[number];
export const DEFAULT_PAGE_SIZE: PageSize = 25;

export type DataTablePagination =
  | {
      kind: "offset";
      page: number;
      pageSize: PageSize;
      total: number;
      onChange: (page: number, pageSize: PageSize) => void;
    }
  | {
      kind: "cursor";
      hasPrevious: boolean;
      hasNext: boolean;
      onPrevious: () => void;
      onNext: () => void;
    };

function isPageSize(value: number): value is PageSize {
  return PAGE_SIZE_OPTIONS.some((option) => option === value);
}

interface DataTableProps<Row extends object>
  extends Pick<TableProps<Row>, "columns" | "rowSelection" | "onRow" | "scroll" | "expandable"> {
  rows: readonly Row[];
  rowKey: Extract<keyof Row, string> | ((row: Row) => string);
  loading?: boolean;
  error?: { onRetry: () => void; reference?: string } | null;
  empty?: { title: ReactNode; description?: ReactNode; action?: ReactNode };
  pagination?: DataTablePagination;
  toolbar?: ReactNode;
}

export function DataTable<Row extends object>({
  rows,
  rowKey,
  columns,
  loading = false,
  error = null,
  empty,
  pagination,
  toolbar,
  rowSelection,
  onRow,
  scroll,
  expandable,
}: DataTableProps<Row>) {
  const t = useTranslations("Table");

  const emptyContent =
    error !== null ? (
      <ResultState kind="error" onRetry={error.onRetry} reference={error.reference} />
    ) : (
      <EmptyState title={empty?.title ?? t("emptyTitle")} description={empty?.description} action={empty?.action} />
    );

  return (
    <div>
      {toolbar !== undefined && <div className="mb-3">{toolbar}</div>}
      <Table<Row>
        dataSource={error !== null ? [] : [...rows]}
        rowKey={rowKey}
        columns={columns}
        loading={loading}
        size="middle"
        bordered={false}
        sticky
        scroll={scroll ?? { x: "max-content" }}
        rowSelection={rowSelection}
        onRow={onRow}
        expandable={expandable}
        locale={{ emptyText: emptyContent }}
        pagination={
          pagination?.kind === "offset"
            ? {
                current: pagination.page,
                pageSize: pagination.pageSize,
                total: pagination.total,
                pageSizeOptions: PAGE_SIZE_OPTIONS.map(String),
                showSizeChanger: true,
                showTotal: (total, [from, to]) => t("range", { from, to, total }),
                onChange: (page, pageSize) => {
                  if (isPageSize(pageSize)) {
                    pagination.onChange(page, pageSize);
                  }
                },
              }
            : false
        }
      />
      {pagination?.kind === "cursor" && (
        <Flex justify="flex-end" align="center" gap={8} className="mt-3">
          <Button icon={<LeftOutlined />} disabled={!pagination.hasPrevious || loading} onClick={pagination.onPrevious}>
            {t("previous")}
          </Button>
          <Button disabled={!pagination.hasNext || loading} onClick={pagination.onNext}>
            {t("next")}
            <RightOutlined />
          </Button>
        </Flex>
      )}
    </div>
  );
}
