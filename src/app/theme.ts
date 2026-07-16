import type { ThemeConfig } from 'antd';

export const theme: ThemeConfig = {
  token: {
    colorPrimary: '#0f766e',
    colorSuccess: '#16a34a',
    colorWarning: '#d97706',
    colorError: '#dc2626',
    colorInfo: '#2563eb',
    borderRadius: 6,
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  components: {
    Layout: {
      headerBg: '#ffffff',
      siderBg: '#0f172a',
      bodyBg: '#f6f8fb',
    },
    Menu: {
      darkItemBg: '#0f172a',
      darkSubMenuItemBg: '#111827',
      darkItemSelectedBg: '#0f766e',
    },
    Card: {
      borderRadiusLG: 8,
    },
  },
};
