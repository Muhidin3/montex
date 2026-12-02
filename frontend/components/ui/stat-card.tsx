"use client";

import { Card, Flex, Typography } from "antd";
import type { ReactNode } from "react";

interface StatCardProps {
  label: ReactNode;
  value: ReactNode;
  footnote?: ReactNode;
  tone?: "default" | "attention";
}

export function StatCard({ label, value, footnote, tone = "default" }: StatCardProps) {
  return (
    <Card className="h-full" styles={{ body: { padding: 20 } }}>
      <Flex vertical gap={6}>
        <Typography.Text type="secondary" className="text-[13px]">
          {label}
        </Typography.Text>
        <Typography.Text
          strong
          className="tabular-nums text-[26px] leading-tight tracking-tight"
          type={tone === "attention" ? "danger" : undefined}
        >
          {value}
        </Typography.Text>
        {footnote !== undefined && (
          <Typography.Text type="secondary" className="text-xs">
            {footnote}
          </Typography.Text>
        )}
      </Flex>
    </Card>
  );
}
