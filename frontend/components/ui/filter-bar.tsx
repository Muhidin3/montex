"use client";

import { Button, Flex } from "antd";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

interface FilterBarProps {
  children: ReactNode;
  onReset?: () => void;
  actions?: ReactNode;
}

export function FilterBar({ children, onReset, actions }: FilterBarProps) {
  const t = useTranslations("Table");
  return (
    <Flex wrap justify="space-between" align="center" gap={12}>
      <Flex wrap align="center" gap={8} className="min-w-0 flex-1">
        {children}
        {onReset !== undefined && (
          <Button type="link" onClick={onReset} className="px-1">
            {t("resetFilters")}
          </Button>
        )}
      </Flex>
      {actions !== undefined && (
        <Flex wrap gap={8}>
          {actions}
        </Flex>
      )}
    </Flex>
  );
}
