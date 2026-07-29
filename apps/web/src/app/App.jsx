import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { AppRouter } from './router.jsx';
import { ErrorBoundary } from '../components/ErrorBoundary.jsx';

const queryClient = new QueryClient();

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AppRouter />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
