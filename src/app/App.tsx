import { AppProviders } from './providers/AppProviders';
import { AppShell } from '@/components/layout/AppShell';

export default function App() {
  return (
    <AppProviders>
      <AppShell />
    </AppProviders>
  );
}
