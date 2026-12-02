import { Card, Skeleton } from "antd";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { AppstoreOutlined } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentUser } from "@/lib/auth/current-user";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Overview");
  return { title: t("pageTitle") };
}

async function Greeting() {
  const [t, user] = await Promise.all([getTranslations("Overview"), getCurrentUser()]);
  return (
    <PageHeader
      title={t("greeting", { name: user.displayName })}
      description={t("description")}
    />
  );
}

export default async function OverviewPage() {
  const t = await getTranslations("Overview");
  return (
    <>
      <Suspense fallback={<Skeleton active title paragraph={{ rows: 1 }} className="mb-5" />}>
        <Greeting />
      </Suspense>
      <Card>
        <EmptyState icon={<AppstoreOutlined />} title={t("emptyTitle")} description={t("emptyDescription")} />
      </Card>
    </>
  );
}
