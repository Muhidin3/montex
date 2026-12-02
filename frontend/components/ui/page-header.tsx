"use client";

import { Flex, Typography } from "antd";
import type { ReactNode } from "react";

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, description, meta, actions }: PageHeaderProps) {
  return (
    <Flex wrap justify="space-between" align="flex-end" gap={16} className="mb-6">
      <Flex vertical gap={4} className="min-w-0">
        <Typography.Title level={3} className="text-2xl font-semibold tracking-tight">
          {title}
        </Typography.Title>
        {description !== undefined && (
          <Typography.Text type="secondary">{description}</Typography.Text>
        )}
        {meta !== undefined && <div className="mt-1">{meta}</div>}
      </Flex>
      {actions !== undefined && (
        <Flex wrap gap={8} align="center">
          {actions}
        </Flex>
      )}
    </Flex>
  );
}
