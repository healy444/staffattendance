import { ConfigProvider } from 'antd';
import { RouterProvider } from 'react-router-dom';
import { AppProviders } from './providers';
import { router } from './router';
import { theme } from './theme';

export function App() {
  return (
    <ConfigProvider theme={theme}>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </ConfigProvider>
  );
}
