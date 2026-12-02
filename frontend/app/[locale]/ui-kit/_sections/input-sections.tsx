"use client";

import { DeleteOutlined, DownloadOutlined, PlusOutlined, SearchOutlined } from "@ant-design/icons";
import {
  App,
  Button,
  Checkbox,
  Col,
  DatePicker,
  Flex,
  Form,
  Input,
  InputNumber,
  Radio,
  Row,
  Select,
  Switch,
  TimePicker,
} from "antd";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ReasonModal } from "@/components/ui/reason-modal";
import { CatalogSection, Variant } from "../_review/review-section";

const SAMPLE_REASON_MAX_LENGTH = 500;
const COLOR_OPTIONS = [
  { value: "1045", label: "1045" },
  { value: "2210", label: "2210" },
  { value: "3318", label: "3318" },
];

export function FormsSection() {
  const t = useTranslations("UiKit");
  return (
    <CatalogSection id="forms">
      <Form layout="vertical" requiredMark={false}>
        <Row gutter={16}>
          <Col xs={24} md={12} xl={8}>
            <Form.Item label={t("columns.roll")}>
              <Input placeholder="R-0148" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12} xl={8}>
            <Form.Item label={t("filters.search")}>
              <Input prefix={<SearchOutlined />} allowClear placeholder={t("filters.search")} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12} xl={8}>
            <Form.Item label={t("columns.color")}>
              <Select placeholder={t("filters.select")} options={COLOR_OPTIONS} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12} xl={8}>
            <Form.Item label={t("forms.multiSelect")}>
              <Select mode="multiple" defaultValue={["1045", "2210"]} options={COLOR_OPTIONS} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12} xl={8}>
            <Form.Item label={t("columns.weight")} extra={t("form.weightHelp")}>
              <InputNumber<string> stringMode min="0" step="0.001" precision={3} suffix="kg" className="w-full" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12} xl={8}>
            <Form.Item label={t("columns.length")} validateStatus="error" help={t("form.lengthError")}>
              <InputNumber<string> stringMode min="0" step="0.01" precision={2} suffix="m" className="w-full" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12} xl={8}>
            <Form.Item label={t("forms.date")}>
              <DatePicker className="w-full" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12} xl={8}>
            <Form.Item label={t("forms.time")}>
              <TimePicker format="HH:mm" className="w-full" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12} xl={8}>
            <Form.Item label={t("forms.disabled")}>
              <Input disabled value="FR-2026-00015" />
            </Form.Item>
          </Col>
          <Col xs={24} xl={16}>
            <Form.Item label={t("forms.remarks")}>
              <Input.TextArea rows={3} showCount maxLength={SAMPLE_REASON_MAX_LENGTH} />
            </Form.Item>
          </Col>
          <Col xs={24} xl={8}>
            <Form.Item label={t("forms.unit")}>
              <Radio.Group optionType="button" buttonStyle="solid" defaultValue="kg" options={[{ value: "kg", label: "kg" }, { value: "m", label: "m" }]} />
            </Form.Item>
            <Flex vertical gap={10}>
              <Checkbox defaultChecked>{t("forms.checkbox")}</Checkbox>
              <Flex align="center" gap={8}>
                <Switch defaultChecked size="small" />
                <span className="text-sm">{t("forms.switch")}</span>
              </Flex>
            </Flex>
          </Col>
        </Row>
        <Flex justify="flex-end" gap={8} className="mt-2">
          <Button>{t("actions.saveDraft")}</Button>
          <Button type="primary">{t("actions.submit")}</Button>
        </Flex>
      </Form>
    </CatalogSection>
  );
}

export function ButtonsSection() {
  const t = useTranslations("UiKit");
  return (
    <CatalogSection id="buttons">
      <Flex vertical gap={20}>
        <Variant label={t("buttons.kinds")}>
          <Flex wrap gap={8}>
            <Button type="primary">{t("actions.submit")}</Button>
            <Button>{t("actions.saveDraft")}</Button>
            <Button type="dashed" icon={<PlusOutlined />}>
              {t("actions.addRoll")}
            </Button>
            <Button type="text" icon={<DownloadOutlined />}>
              {t("actions.export")}
            </Button>
            <Button type="link">{t("buttons.link")}</Button>
            <Button danger icon={<DeleteOutlined />}>
              {t("actions.cancelDocument")}
            </Button>
          </Flex>
        </Variant>
        <Variant label={t("buttons.states")}>
          <Flex wrap gap={8}>
            <Button type="primary" loading>
              {t("actions.submit")}
            </Button>
            <Button type="primary" disabled>
              {t("actions.submit")}
            </Button>
            <Button disabled>{t("actions.saveDraft")}</Button>
          </Flex>
        </Variant>
        <Variant label={t("buttons.sizes")}>
          <Flex wrap align="center" gap={8}>
            <Button size="small">{t("buttons.small")}</Button>
            <Button>{t("buttons.middle")}</Button>
            <Button size="large" type="primary">
              {t("buttons.large")}
            </Button>
          </Flex>
        </Variant>
      </Flex>
    </CatalogSection>
  );
}

export function DialogsSection() {
  const t = useTranslations("UiKit");
  const { message, notification } = App.useApp();
  const [reasonOpen, setReasonOpen] = useState(false);
  const [failingOpen, setFailingOpen] = useState(false);

  return (
    <CatalogSection id="dialogs">
      <Flex wrap gap={8}>
        <Button onClick={() => setReasonOpen(true)}>{t("actions.requestCorrection")}</Button>
        <Button danger onClick={() => setFailingOpen(true)}>
          {t("dialogs.cancelWithError")}
        </Button>
        <Button onClick={() => message.success(t("dialogs.saved"))}>{t("dialogs.successMessage")}</Button>
        <Button onClick={() => message.error(t("dialogs.failed"))}>{t("dialogs.errorMessage")}</Button>
        <Button
          onClick={() =>
            notification.warning({ title: t("dialogs.notificationTitle"), description: t("dialogs.notificationBody") })
          }
        >
          {t("dialogs.notification")}
        </Button>
      </Flex>
      <ReasonModal
        open={reasonOpen}
        title={t("actions.requestCorrection")}
        description={t("reason.description")}
        confirmLabel={t("reason.confirm")}
        maxLength={SAMPLE_REASON_MAX_LENGTH}
        onCancel={() => setReasonOpen(false)}
        onSubmit={async () => {
          setReasonOpen(false);
          message.success(t("dialogs.saved"));
          return { ok: true };
        }}
      />
      <ReasonModal
        open={failingOpen}
        danger
        title={t("actions.cancelDocument")}
        description={t("dialogs.cancelDescription")}
        confirmLabel={t("actions.cancelDocument")}
        maxLength={SAMPLE_REASON_MAX_LENGTH}
        onCancel={() => setFailingOpen(false)}
        onSubmit={async () => ({ ok: false, message: t("dialogs.failed") })}
      />
    </CatalogSection>
  );
}
