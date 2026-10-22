import type { ThemeConfig } from 'antd'
import { uiTokens as t } from './tokens'

export const themeConfig: ThemeConfig = {
  token: {
    colorPrimary: t['color-brand-main'],
    colorInfo: t['color-brand-main'],
    colorSuccess: t['color-success-main'],
    colorWarning: t['color-warning-main'],
    colorError: t['color-danger-main'],
    fontFamily: t['font-family-sans'],
    fontSize: 14,
    controlHeight: Number.parseInt(t['control-height']),
    controlHeightSM: Number.parseInt(t['control-height-small']),
    colorText: t['color-text-primary'],
    colorTextSecondary: t['color-text-secondary'],
    colorBorder: t['color-border'],
    borderRadius: 8,
  },
  components: {
    Input: { activeShadow: '0 0 0 3px rgba(0,81,213,.10)' },
    Select: { optionSelectedBg: t['color-brand-bg'] },
    Form: { itemMarginBottom: 20, labelColor: t['color-text-secondary'], labelFontSize: 13 },
    Modal: { borderRadiusLG: 14, titleFontSize: 17 },
    Alert: { borderRadiusLG: 8 },
    Layout: {
      siderBg: t['color-bg-container'],
      headerBg: t['color-bg-container'],
      bodyBg: t['color-bg-layout'],
    },
    Menu: {
      itemBg: t['color-bg-container'],
      itemColor: t['color-text-secondary'],
      itemSelectedBg: t['color-brand-bg'],
      itemSelectedColor: t['color-brand-main'],
      itemHoverBg: t['color-bg-layout'],
      itemHoverColor: t['color-brand-main'],
      itemBorderRadius: 8,
      itemMarginInline: 8,
      groupTitleColor: t['color-text-tertiary'],
      groupTitleFontSize: 11,
    },
    Button: {
      borderRadius: 8,
      controlHeight: 38,
    },
    Table: {
      borderRadius: 8,
      headerBg: t['table-header-bg'],
      headerColor: t['table-header-text'],
      headerSortActiveBg: t['table-header-hover'],
      headerSortHoverBg: t['table-header-hover'],
      rowSelectedBg: t['color-brand-bg'],
      cellFontSize: 13,
      cellPaddingBlock: 12,
    },
    Tabs: { titleFontSize: 14, horizontalItemGutter: 24 },
    Descriptions: { labelBg: t['color-bg-layout'], itemPaddingBottom: 16 },
    Drawer: { footerPaddingBlock: 16, footerPaddingInline: 24 },
    Card: {
      headerFontSize: 16,
      headerFontSizeSM: 14,
      bodyPadding: 24,
      bodyPaddingSM: 16,
      borderRadiusLG: 12,
    },
  },
}

