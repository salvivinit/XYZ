import { lazy, Suspense } from 'react';
import AppRoutes from './routes/AppRoutes';

const Admin = lazy(() => import('./pages/Admin'));
export default function App() {
  return <Suspense fallback={<p className="p-10" role="status">Loading…</p>}><AppRoutes Admin={Admin} /></Suspense>;
}
