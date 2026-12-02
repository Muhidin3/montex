"use client";

import { Card } from "antd";
import { ResultState } from "@/components/ui/result-state";

export default function WorkspaceError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <Card>
      <ResultState kind="error" onRetry={retry} reference={error.digest} />
    </Card>
  );
}
