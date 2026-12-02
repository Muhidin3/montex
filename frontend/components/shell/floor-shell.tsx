"use client";

import { ArrowLeftOutlined } from "@ant-design/icons";
import { Button, ConfigProvider, Flex, Typography } from "antd";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { useRouter } from "@/i18n/navigation";
import { floorTheme } from "@/theme/antd-theme";
import { palette } from "@/theme/palette";
import { ConnectionStatus, OfflineBanner } from "./connection-status";

interface FloorShellProps {
  title: ReactNode;
  context?: ReactNode;
  backHref?: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function FloorShell({ title, context, backHref, footer, children }: FloorShellProps) {
  const t = useTranslations("Shell");
  const router = useRouter();

  return (
    <ConfigProvider theme={floorTheme} componentSize="large">
      <div className="flex min-h-screen flex-col" style={{ background: palette.paper[100] }}>
        <header
          className="sticky top-0 z-10 flex min-h-16 items-center gap-3 border-b px-3 sm:px-5"
          style={{ background: palette.paper[0], borderColor: palette.paper[200] }}
        >
          {backHref !== undefined && (
            <Button
              type="text"
              aria-label={t("back")}
              icon={<ArrowLeftOutlined />}
              onClick={() => router.push(backHref)}
            />
          )}
          <Flex vertical className="min-w-0 flex-1">
            <Typography.Title level={4} className="text-lg sm:text-xl" ellipsis>
              {title}
            </Typography.Title>
            {context !== undefined && (
              <Typography.Text type="secondary" className="text-sm" ellipsis>
                {context}
              </Typography.Text>
            )}
          </Flex>
          <ConnectionStatus />
        </header>
        <OfflineBanner />
        <main className="mx-auto w-full max-w-3xl flex-1 px-3 py-4 sm:px-5 sm:py-6">{children}</main>
        {footer !== undefined && (
          <footer
            className="sticky bottom-0 border-t px-3 py-3 sm:px-5"
            style={{ background: palette.paper[0], borderColor: palette.paper[200] }}
          >
            <div className="mx-auto w-full max-w-3xl">{footer}</div>
          </footer>
        )}
      </div>
    </ConfigProvider>
  );
}
