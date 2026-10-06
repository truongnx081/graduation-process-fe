import type { ThemeConfig } from 'antd'

export const themeConfig: ThemeConfig = {
  token: {
    colorPrimary: '#0051d5',
    colorInfo: '#0051d5',
    colorSuccess: '#059669',
    colorWarning: '#d97706',
    colorError: '#dc2626',
    fontFamily: "'Roboto Variable', Roboto, Arial, sans-serif",
    fontSize: 14,
    controlHeight: 38,
    colorText: '#0f172a',
    colorTextSecondary: '#64748b',
    colorBorder: '#e2e8f0',
    borderRadius: 8,
  },
  components: {
    Input: { activeShadow: '0 0 0 3px rgba(0,81,213,.10)' },
    Select: { optionSelectedBg: '#eff6ff' },
    Form: { itemMarginBottom: 20, labelColor: '#334155', labelFontSize: 13 },
    Modal: { borderRadiusLG: 14, titleFontSize: 17 },
    Alert: { borderRadiusLG: 8 },
    Layout: {
      siderBg: '#ffffff',
      headerBg: '#ffffff',
      bodyBg: '#f8fafc',
    },
    Menu: {
      itemBg: '#ffffff',
      itemColor: '#334155',
      itemSelectedBg: '#eff6ff',
      itemSelectedColor: '#0051d5',
      itemHoverBg: '#f8fafc',
      itemHoverColor: '#0051d5',
      itemBorderRadius: 8,
      itemMarginInline: 8,
      groupTitleColor: '#94a3b8',
      groupTitleFontSize: 11,
    },
    Button: {
      borderRadius: 8,
      controlHeight: 38,
    },
    Table: {
      borderRadius: 8,
      headerBg: '#f1f5f9',
    },
    Card: {
      borderRadiusLG: 12,
    },
  },
}

