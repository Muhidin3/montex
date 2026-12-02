"use client";

import { ArrowRightOutlined, LockOutlined, MailOutlined } from "@ant-design/icons";
import { Alert, Button, ConfigProvider, Form, Input, Popover, type ThemeConfig } from "antd";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { useRouter } from "@/i18n/navigation";
import { login, type LoginCredentials, type LoginFailure } from "@/lib/api/auth";
import { palette } from "@/theme/palette";

const FAILURE_MESSAGE_KEYS = {
  INVALID_CREDENTIALS: "errors.invalidCredentials",
  TOO_MANY_ATTEMPTS: "errors.tooManyAttempts",
  NETWORK: "errors.network",
  UNEXPECTED: "errors.unexpected",
} as const satisfies Record<LoginFailure, string>;

const FORM_NAME = "login";
const PASSWORD_FIELD_ID = `${FORM_NAME}_password`;
const EMAIL_FIELD_ID = `${FORM_NAME}_email`;

const loginFormTheme: ThemeConfig = {
  token: {
    colorPrimary: palette.navy[900],
    colorBgContainer: palette.blue[50],
    colorBorder: palette.blue[100],
    borderRadius: 10,
    borderRadiusLG: 12,
    controlHeightLG: 48,
    fontSizeLG: 15,
  },
  components: {
    Input: {
      activeBg: palette.paper[0],
      hoverBg: palette.blue[50],
      activeShadow: `0 0 0 3px ${palette.blue[100]}`,
      paddingInlineLG: 14,
    },
    Button: {
      primaryShadow: "none",
      contentFontSizeLG: 15,
      fontWeight: 600,
    },
  },
};

function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-medium" style={{ color: palette.ink[800] }}>
      {children}
    </label>
  );
}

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

  const iconStyle = { color: palette.ink[500] };

  return (
    <div>
      <h1 className="text-[30px] font-semibold leading-tight tracking-tight" style={{ color: palette.navy[900] }}>
        {t("heading")}
      </h1>
      <p className="mb-8 mt-3 text-[15px] leading-relaxed" style={{ color: palette.ink[600] }}>
        {t("subheading")}
      </p>
      <ConfigProvider theme={loginFormTheme}>
        <Form<LoginCredentials>
          name={FORM_NAME}
          layout="vertical"
          requiredMark={false}
          onFinish={handleFinish}
          disabled={submitting}
          size="large"
        >
          {failure !== null && (
            <Form.Item>
              <Alert type="error" showIcon title={t(FAILURE_MESSAGE_KEYS[failure])} />
            </Form.Item>
          )}
          <div className="mb-2">
            <FieldLabel htmlFor={EMAIL_FIELD_ID}>{t("email")}</FieldLabel>
          </div>
          <Form.Item
            name="email"
            rules={[
              { required: true, whitespace: true, message: t("emailRequired") },
              { type: "email", message: t("emailInvalid") },
            ]}
          >
            <Input
              type="email"
              autoComplete="username"
              autoFocus={autoFocus}
              placeholder={t("emailPlaceholder")}
              prefix={<MailOutlined style={iconStyle} className="me-1" />}
            />
          </Form.Item>
          <div className="mb-2 flex items-center justify-between">
            <FieldLabel htmlFor={PASSWORD_FIELD_ID}>{t("password")}</FieldLabel>
            <Popover content={<p className="m-0 max-w-60 text-[13px]">{t("helpText")}</p>} trigger="click" placement="topRight">
              <button
                type="button"
                className="cursor-pointer border-0 bg-transparent p-0 text-[13px] font-medium hover:underline"
                style={{ color: palette.ink[600] }}
              >
                {t("forgotPassword")}
              </button>
            </Popover>
          </div>
          <Form.Item name="password" rules={[{ required: true, message: t("passwordRequired") }]}>
            <Input.Password
              autoComplete="current-password"
              placeholder={t("passwordPlaceholder")}
              prefix={<LockOutlined style={iconStyle} className="me-1" />}
            />
          </Form.Item>
          <Form.Item className="mb-0 mt-8">
            <Button type="primary" htmlType="submit" block loading={submitting} iconPlacement="end" icon={<ArrowRightOutlined />}>
              {t("submit")}
            </Button>
          </Form.Item>
        </Form>
      </ConfigProvider>
    </div>
  );
}
