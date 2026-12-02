"use client";

import { Alert, Form, Input, Modal } from "antd";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";

interface ReasonModalProps {
  open: boolean;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel: ReactNode;
  maxLength: number;
  danger?: boolean;
  onCancel: () => void;
  onSubmit: (reason: string) => Promise<{ ok: true } | { ok: false; message: string }>;
}

interface ReasonFormValues {
  reason: string;
}

export function ReasonModal({
  open,
  title,
  description,
  confirmLabel,
  maxLength,
  danger = false,
  onCancel,
  onSubmit,
}: ReasonModalProps) {
  const t = useTranslations("ReasonModal");
  const [form] = Form.useForm<ReasonFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function handleFinish(values: ReasonFormValues) {
    setSubmitting(true);
    setFailure(null);
    const outcome = await onSubmit(values.reason.trim());
    setSubmitting(false);
    if (outcome.ok) {
      form.resetFields();
      return;
    }
    setFailure(outcome.message);
  }

  return (
    <Modal
      open={open}
      title={title}
      okText={confirmLabel}
      cancelText={t("cancel")}
      okButtonProps={{ danger, loading: submitting, htmlType: "submit", form: "reason-modal-form" }}
      cancelButtonProps={{ disabled: submitting }}
      onCancel={onCancel}
      mask={{ closable: !submitting }}
      destroyOnHidden
    >
      {description !== undefined && <p className="mb-4">{description}</p>}
      {failure !== null && <Alert type="error" showIcon title={failure} className="mb-4" />}
      <Form<ReasonFormValues>
        id="reason-modal-form"
        form={form}
        layout="vertical"
        requiredMark={false}
        disabled={submitting}
        onFinish={handleFinish}
      >
        <Form.Item
          name="reason"
          label={t("label")}
          rules={[{ required: true, whitespace: true, message: t("required") }]}
        >
          <Input.TextArea rows={4} maxLength={maxLength} showCount autoFocus />
        </Form.Item>
      </Form>
    </Modal>
  );
}
