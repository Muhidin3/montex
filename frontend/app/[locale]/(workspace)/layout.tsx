import { Skeleton } from "antd";
import { Suspense } from "react";
import { AccountMenu } from "@/components/shell/account-menu";
import { AppShell } from "@/components/shell/app-shell";
import { SideNavigation } from "@/components/shell/side-navigation";
import { getCurrentUser } from "@/lib/auth/current-user";

async function WorkspaceNavigation() {
  const user = await getCurrentUser();
  return <SideNavigation permissions={user.permissions} />;
}

async function WorkspaceAccount() {
  const user = await getCurrentUser();
  return <AccountMenu displayName={user.displayName} roleNames={user.roles.map((role) => role.name)} />;
}

function NavigationPlaceholder() {
  return (
    <div className="px-4 pt-2 opacity-20">
      <Skeleton active title={false} paragraph={{ rows: 6 }} />
    </div>
  );
}

export default function WorkspaceLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <AppShell
      navigation={
        <Suspense fallback={<NavigationPlaceholder />}>
          <WorkspaceNavigation />
        </Suspense>
      }
      account={
        <Suspense
          fallback={<span aria-hidden="true" className="inline-block size-[30px] rounded-full bg-[var(--erp-color-fill-secondary)]" />}
        >
          <WorkspaceAccount />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
