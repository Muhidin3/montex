"use client";

import { LogoutOutlined } from "@ant-design/icons";
import { App, Avatar, Dropdown, Flex, Typography } from "antd";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { logout } from "@/lib/api/auth";
import { palette } from "@/theme/palette";

interface AccountMenuProps {
  displayName: string;
  roleNames: string[];
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter((part) => part.length > 0);
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function AccountMenu({ displayName, roleNames }: AccountMenuProps) {
  const t = useTranslations("Shell.account");
  const router = useRouter();
  const { message } = App.useApp();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    const outcome = await logout();
    if (outcome.ok) {
      router.replace("/login");
      router.refresh();
      return;
    }
    setSigningOut(false);
    message.error(outcome.failure === "NETWORK" ? t("signOutNetworkError") : t("signOutError"));
  }

  return (
    <Dropdown
      trigger={["click"]}
      placement="bottomRight"
      menu={{
        items: [
          {
            key: "identity",
            type: "group",
            label: (
              <Flex vertical className="py-1">
                <Typography.Text strong>{displayName}</Typography.Text>
                {roleNames.length > 0 && (
                  <Typography.Text type="secondary" className="text-xs">
                    {roleNames.join(", ")}
                  </Typography.Text>
                )}
              </Flex>
            ),
          },
          { type: "divider" },
          {
            key: "sign-out",
            icon: <LogoutOutlined />,
            label: t("signOut"),
            disabled: signingOut,
            onClick: () => void handleSignOut(),
          },
        ],
      }}
    >
      <button
        type="button"
        aria-label={t("menuLabel", { name: displayName })}
        className="flex cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent p-1"
      >
        <Avatar size={30} style={{ background: palette.blue[100], color: palette.blue[700], fontWeight: 600 }}>
          {initialsOf(displayName)}
        </Avatar>
        <span className="hidden max-w-40 truncate text-sm font-medium md:inline" style={{ color: palette.ink[900] }}>
          {displayName}
        </span>
      </button>
    </Dropdown>
  );
}
