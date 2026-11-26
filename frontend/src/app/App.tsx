import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppRoutes } from '../routes';
import { DatasetProvider } from '../context/DatasetContext';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <DatasetProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </DatasetProvider>
    </QueryClientProvider>
  );
};
