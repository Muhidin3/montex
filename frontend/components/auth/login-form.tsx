"use client";

import { Alert, Button, Card, Form, Input, Typography } from "antd";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { login, type LoginCredentials, type LoginFailure } from "@/lib/api/auth";

const FAILURE_MESSAGE_KEYS = {
  INVALID_CREDENTIALS: "errors.invalidCredentials",
  TOO_MANY_ATTEMPTS: "errors.tooManyAttempts",
  NETWORK: "errors.network",
  UNEXPECTED: "errors.unexpected",
} as const satisfies Record<LoginFailure, string>;

export function LoginForm({ autoFocus = true }: { autoFocus?: boolean }) {
  const t = useTranslations("Login");
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<LoginFailure | null>(null);

  async function handleFinish(values: LoginCredentials) {
    setSubmitting(true);
    setFailure(null);
    const outcome = await login(values);
    if (outcome.ok) {
      router.replace("/");
      return;
    }
    setFailure(outcome.failure);
    setSubmitting(false);
  }

  return (
    <Card className="rounded-[20px] shadow-[0_1px_2px_rgba(7,12,24,0.04),0_12px_32px_rgba(7,12,24,0.06)]" styles={{ body: { padding: 32 } }}>
      <div className="mb-6">
        <Typography.Title level={3} className="text-[22px]">
          {t("heading")}
        </Typography.Title>
        <Typography.Text type="secondary">{t("subheading")}</Typography.Text>
      </div>
      <Form<LoginCredentials>
        layout="vertical"
        requiredMark={false}
        onFinish={handleFinish}
        disabled={submitting}
        size="large"
      >
        {failure !== null && (
          <Form.Item>
            <Alert
              type="error"
              showIcon
              title={t(FAILURE_MESSAGE_KEYS[failure])}
            />
          </Form.Item>
        )}
        <Form.Item
          label={t("email")}
          name="email"
          rules={[
            { required: true, whitespace: true, message: t("emailRequired") },
            { type: "email", message: t("emailInvalid") },
          ]}
        >
          <Input type="email" autoComplete="username" autoFocus={autoFocus} />
        </Form.Item>
        <Form.Item
          label={t("password")}
          name="password"
          rules={[{ required: true, message: t("passwordRequired") }]}
        >
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Form.Item className="mb-0 mt-2">
          <Button type="primary" htmlType="submit" block loading={submitting}>
            {t("submit")}
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
}
