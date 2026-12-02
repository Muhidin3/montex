"use client";

import { MenuFoldOutlined, MenuUnfoldOutlined } from "@ant-design/icons";
import { Button, Drawer, Flex, Grid, Layout } from "antd";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { usePathname } from "@/i18n/navigation";
import { SIDER_COLLAPSED_WIDTH, SIDER_WIDTH } from "@/theme/antd-theme";
import { palette } from "@/theme/palette";
import { BrandMark } from "./brand-mark";
import { ConnectionStatus, OfflineBanner } from "./connection-status";
import { LocaleSwitcher } from "./locale-switcher";

interface AppShellProps {
  navigation: ReactNode;
  account: ReactNode;
  children: ReactNode;
}

export function AppShell({ navigation, account, children }: AppShellProps) {
  const t = useTranslations("Shell");
  const screens = Grid.useBreakpoint();
  const isCompact = screens.lg === false;
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const [drawerOpenedAt, setDrawerOpenedAt] = useState<string | null>(null);
  const drawerOpen = drawerOpenedAt === pathname;

  const sidebarContent = (
    <Flex vertical className="h-full">
      <div className="flex h-16 shrink-0 items-center border-b border-white/[0.06] px-4">
        <BrandMark collapsed={!isCompact && collapsed} tone="dark" />
      </div>
      <nav aria-label={t("mainNavigation")} className="flex-1 overflow-y-auto py-3">
        {navigation}
      </nav>
    </Flex>
  );

  return (
    <Layout className="min-h-screen">
      {isCompact ? (
        <Drawer
          open={drawerOpen}
          onClose={() => setDrawerOpenedAt(null)}
          placement="left"
          size={SIDER_WIDTH}
          closable={false}
          styles={{ body: { padding: 0, background: palette.navy[950] } }}
        >
          {sidebarContent}
        </Drawer>
      ) : (
        <Layout.Sider
          width={SIDER_WIDTH}
          collapsedWidth={SIDER_COLLAPSED_WIDTH}
          collapsed={collapsed}
          trigger={null}
          collapsible
          className="sticky top-0 h-screen"
        >
          {sidebarContent}
        </Layout.Sider>
      )}
      <Layout className="min-w-0">
        <Layout.Header
          className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-white/80 backdrop-blur-md"
          style={{ borderColor: palette.paper[200] }}
        >
          <Button
            type="text"
            aria-label={collapsed || isCompact ? t("openNavigation") : t("collapseNavigation")}
            icon={collapsed || isCompact ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => (isCompact ? setDrawerOpenedAt(pathname) : setCollapsed((value) => !value))}
          />
          <Flex align="center" gap={16}>
            <ConnectionStatus />
            <LocaleSwitcher />
            {account}
          </Flex>
        </Layout.Header>
        <OfflineBanner />
        <Layout.Content className="px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </Layout.Content>
      </Layout>
    </Layout>
  );
}
