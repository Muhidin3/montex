"use client";

import { Menu, type MenuProps } from "antd";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { activeNavigationKey, visibleNavigation } from "./navigation";

export function SideNavigation({ permissions }: { permissions: string[] }) {
  const t = useTranslations("Navigation");
  const pathname = usePathname();

  const items: MenuProps["items"] = visibleNavigation(permissions).map((group) => {
    const children = group.items.map((item) => ({
      key: item.key,
      icon: item.icon,
      label: <Link href={item.href}>{t(`items.${item.key}`)}</Link>,
    }));
    if (group.key === null) {
      return { type: "group" as const, key: "root", children };
    }
    return { type: "group" as const, key: group.key, label: t(`groups.${group.key}`), children };
  });

  return (
    <Menu
      theme="dark"
      mode="inline"
      selectedKeys={[activeNavigationKey(pathname)]}
      items={items}
      className="border-e-0"
    />
  );
}
