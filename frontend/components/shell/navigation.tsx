import {
  AppstoreOutlined,
  AuditOutlined,
  BarChartOutlined,
  CalendarOutlined,
  CheckSquareOutlined,
  ClockCircleOutlined,
  DatabaseOutlined,
  DollarOutlined,
  ExceptionOutlined,
  GoldOutlined,
  HomeOutlined,
  InboxOutlined,
  PartitionOutlined,
  ScissorOutlined,
  SettingOutlined,
  SkinOutlined,
  SwapOutlined,
  TagsOutlined,
  TeamOutlined,
  UserOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";

export type NavigationLabelKey =
  | "overview"
  | "fabricStore"
  | "cutting"
  | "bundling"
  | "sewing"
  | "quality"
  | "finishing"
  | "packing"
  | "finishedGoods"
  | "defects"
  | "reconciliation"
  | "trims"
  | "costing"
  | "employees"
  | "attendance"
  | "leave"
  | "payroll"
  | "reports"
  | "users"
  | "masterData"
  | "auditLog"
  | "settings";

export type NavigationGroupKey = "production" | "stores" | "people" | "insight" | "administration";

export interface NavigationItem {
  key: NavigationLabelKey;
  href: string;
  icon: ReactNode;
  permissionPrefix: string | null;
}

export interface NavigationGroup {
  key: NavigationGroupKey | null;
  items: NavigationItem[];
}

export const navigation: NavigationGroup[] = [
  {
    key: null,
    items: [{ key: "overview", href: "/", icon: <HomeOutlined />, permissionPrefix: null }],
  },
  {
    key: "production",
    items: [
      { key: "fabricStore", href: "/fabric", icon: <GoldOutlined />, permissionPrefix: "fabric." },
      { key: "cutting", href: "/cutting", icon: <ScissorOutlined />, permissionPrefix: "cutting." },
      { key: "bundling", href: "/bundling", icon: <PartitionOutlined />, permissionPrefix: "bundling." },
      { key: "sewing", href: "/sewing", icon: <ClockCircleOutlined />, permissionPrefix: "sewing." },
      { key: "quality", href: "/qc", icon: <CheckSquareOutlined />, permissionPrefix: "qc." },
      { key: "finishing", href: "/finishing", icon: <SkinOutlined />, permissionPrefix: "finishing." },
      { key: "packing", href: "/packing", icon: <InboxOutlined />, permissionPrefix: "packing." },
      { key: "finishedGoods", href: "/fg", icon: <AppstoreOutlined />, permissionPrefix: "fg." },
      { key: "defects", href: "/defects", icon: <ExceptionOutlined />, permissionPrefix: "defects." },
      {
        key: "reconciliation",
        href: "/reconciliation",
        icon: <SwapOutlined />,
        permissionPrefix: "reconciliation.",
      },
    ],
  },
  {
    key: "stores",
    items: [
      { key: "trims", href: "/trims", icon: <TagsOutlined />, permissionPrefix: "trims." },
      { key: "costing", href: "/costing", icon: <DollarOutlined />, permissionPrefix: "costing." },
    ],
  },
  {
    key: "people",
    items: [
      { key: "employees", href: "/hr/employees", icon: <TeamOutlined />, permissionPrefix: "hr." },
      {
        key: "attendance",
        href: "/hr/attendance",
        icon: <CalendarOutlined />,
        permissionPrefix: "attendance.",
      },
      { key: "leave", href: "/hr/leave", icon: <CalendarOutlined />, permissionPrefix: "leave." },
      { key: "payroll", href: "/payroll", icon: <WalletOutlined />, permissionPrefix: "payroll." },
    ],
  },
  {
    key: "insight",
    items: [
      { key: "reports", href: "/reports", icon: <BarChartOutlined />, permissionPrefix: "reports." },
    ],
  },
  {
    key: "administration",
    items: [
      { key: "users", href: "/admin/users", icon: <UserOutlined />, permissionPrefix: "identity." },
      {
        key: "masterData",
        href: "/admin/master-data",
        icon: <DatabaseOutlined />,
        permissionPrefix: "masterdata.",
      },
      { key: "auditLog", href: "/admin/audit", icon: <AuditOutlined />, permissionPrefix: "audit." },
      { key: "settings", href: "/admin/settings", icon: <SettingOutlined />, permissionPrefix: "settings." },
    ],
  },
];

export function visibleNavigation(permissions: readonly string[]): NavigationGroup[] {
  return navigation
    .map((group) => ({
      key: group.key,
      items: group.items.filter((item) => {
        const prefix = item.permissionPrefix;
        return prefix === null || permissions.some((permission) => permission.startsWith(prefix));
      }),
    }))
    .filter((group) => group.items.length > 0);
}

export function activeNavigationKey(pathname: string): NavigationLabelKey {
  let best: NavigationItem | null = null;
  for (const group of navigation) {
    for (const item of group.items) {
      const matches =
        item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
      if (matches && (best === null || item.href.length > best.href.length)) {
        best = item;
      }
    }
  }
  return best?.key ?? "overview";
}
