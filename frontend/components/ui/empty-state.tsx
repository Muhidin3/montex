"use client";

import { Flex, Typography } from "antd";
import type { ReactNode } from "react";
import { palette } from "@/theme/palette";

interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <Flex vertical align="center" gap={8} className="px-6 py-12 text-center">
      {icon !== undefined && (
        <div
          aria-hidden="true"
          className="mb-1 flex size-11 items-center justify-center rounded-lg text-xl"
          style={{ background: palette.paper[100], color: palette.ink[500] }}
        >
          {icon}
        </div>
      )}
      <Typography.Text strong className="text-[15px]">
        {title}
      </Typography.Text>
      {description !== undefined && (
        <Typography.Text type="secondary" className="max-w-md">
          {description}
        </Typography.Text>
      )}
      {action !== undefined && <div className="mt-3">{action}</div>}
    </Flex>
  );
}
