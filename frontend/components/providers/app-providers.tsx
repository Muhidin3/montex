"use client";

import { App, ConfigProvider } from "antd";
import enUS from "antd/locale/en_US";
import type { ReactNode } from "react";
import { appTheme } from "@/theme/antd-theme";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider theme={appTheme} locale={enUS}>
      <App>{children}</App>
    </ConfigProvider>
  );
}
