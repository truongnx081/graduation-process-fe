import '@fontsource-variable/roboto/wght.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ConfigProvider, App as AntdApp } from 'antd'
import viVN from 'antd/locale/vi_VN'
import './styles/tailwind.css'
import './styles/main.scss'
import App from './App.tsx'

const themeConfig = {
  token: {
    colorPrimary: '#0051d5',
    colorInfo: '#0051d5',
    colorSuccess: '#10b981',
    colorWarning: '#f59e0b',
    colorError: '#ef4444',
    fontFamily: "'Roboto Variable', Roboto, Arial, sans-serif",
    fontSize: 14,
    controlHeight: 38,
    colorText: '#0f172a',
    colorTextSecondary: '#64748b',
    colorBorder: '#e2e8f0',
    borderRadius: 8,
  },
  components: {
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider locale={viVN} theme={themeConfig}>
      <AntdApp>
        <App />
      </AntdApp>
    </ConfigProvider>
  </StrictMode>,
)
