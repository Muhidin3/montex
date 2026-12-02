import type { ThemeConfig } from "antd";
import { palette, tones } from "./palette";

const FONT_STACK =
  "var(--font-inter), var(--font-ethiopic), system-ui, -apple-system, 'Segoe UI', sans-serif";

export const SIDER_WIDTH = 240;
export const SIDER_COLLAPSED_WIDTH = 64;
export const HEADER_HEIGHT = 56;

export const appTheme: ThemeConfig = {
  cssVar: { prefix: "erp", key: "erp" },
  hashed: false,
  token: {
    colorPrimary: palette.blue[500],
    colorInfo: palette.blue[500],
    colorSuccess: palette.green[600],
    colorWarning: palette.amber[600],
    colorError: palette.red[600],
    colorLink: palette.blue[500],
    colorInfoBg: tones.info.background,
    colorInfoBorder: tones.info.border,
    colorSuccessBg: tones.success.background,
    colorSuccessBorder: tones.success.border,
    colorWarningBg: tones.warning.background,
    colorWarningBorder: tones.warning.border,
    colorErrorBg: tones.danger.background,
    colorErrorBorder: tones.danger.border,
    colorTextBase: palette.ink[900],
    colorText: palette.ink[900],
    colorTextSecondary: palette.ink[600],
    colorTextTertiary: palette.ink[500],
    colorTextQuaternary: palette.ink[400],
    colorBgLayout: palette.paper[100],
    colorBgContainer: palette.paper[0],
    colorBgElevated: palette.paper[0],
    colorFillAlter: palette.paper[50],
    colorBorder: palette.paper[300],
    colorBorderSecondary: palette.paper[200],
    colorSplit: palette.paper[200],
    fontFamily: FONT_STACK,
    fontSize: 14,
    fontWeightStrong: 600,
    lineHeight: 1.5715,
    borderRadius: 8,
    borderRadiusLG: 12,
    borderRadiusSM: 6,
    controlHeight: 38,
    controlHeightLG: 44,
    controlHeightSM: 28,
    boxShadow: "0 1px 2px rgba(7, 12, 24, 0.04), 0 6px 16px rgba(7, 12, 24, 0.06)",
    boxShadowSecondary: "0 4px 12px rgba(7, 12, 24, 0.08), 0 16px 40px rgba(7, 12, 24, 0.10)",
    boxShadowTertiary: "0 1px 2px rgba(7, 12, 24, 0.04)",
    motionDurationMid: "0.15s",
    motionDurationSlow: "0.2s",
    wireframe: false,
  },
  components: {
    Layout: {
      headerBg: palette.paper[0],
      headerHeight: HEADER_HEIGHT,
      headerPadding: "0 24px",
      siderBg: palette.navy[950],
      bodyBg: palette.paper[100],
    },
    Menu: {
      darkItemBg: palette.navy[950],
      darkSubMenuItemBg: palette.navy[950],
      darkItemColor: palette.ink[400],
      darkItemHoverColor: palette.paper[0],
      darkItemHoverBg: palette.navy[800],
      darkItemSelectedBg: palette.blue[500],
      darkItemSelectedColor: palette.paper[0],
      darkGroupTitleColor: palette.ink[500],
      itemHeight: 40,
      itemBorderRadius: 8,
      itemMarginInline: 8,
      iconSize: 16,
      collapsedIconSize: 18,
    },
    Card: {
      headerFontSize: 15,
      headerHeight: 52,
      bodyPadding: 20,
    },
    Table: {
      headerBg: palette.paper[50],
      headerColor: palette.ink[600],
      headerSplitColor: "transparent",
      rowHoverBg: palette.paper[50],
      borderColor: palette.paper[200],
      cellPaddingBlock: 12,
      cellPaddingBlockSM: 8,
    },
    Button: {
      fontWeight: 500,
      primaryShadow: "none",
      defaultShadow: "none",
      dangerShadow: "none",
    },
    Tag: {
      defaultBg: palette.paper[100],
      defaultColor: palette.ink[700],
    },
    Typography: {
      titleMarginBottom: 0,
      titleMarginTop: 0,
    },
    Form: {
      labelColor: palette.ink[700],
      verticalLabelPadding: "0 0 6px",
    },
    Statistic: {
      contentFontSize: 26,
      titleFontSize: 13,
    },
  },
};

export const floorTheme: ThemeConfig = {
  token: {
    fontSize: 16,
    controlHeight: 48,
    controlHeightLG: 56,
    controlHeightSM: 40,
    borderRadius: 10,
  },
  components: {
    Button: {
      fontWeight: 600,
      contentFontSizeLG: 18,
    },
    InputNumber: {
      inputFontSizeLG: 22,
    },
    Input: {
      inputFontSizeLG: 18,
    },
    Segmented: {
      itemSelectedBg: palette.blue[500],
      itemSelectedColor: palette.paper[0],
      trackBg: palette.paper[200],
      trackPadding: 4,
    },
  },
};
