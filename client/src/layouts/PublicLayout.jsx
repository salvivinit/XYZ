import { Outlet, useLocation } from 'react-router-dom';
import { Footer, Header, WhatsAppButton } from '../components/layout';
import { ScrollTop } from '../components/common';

export default function PublicLayout() {
  const { pathname } = useLocation();
  return (
    <>
      <ScrollTop path={pathname} />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-[90] focus:bg-paper focus:p-3">Skip to content</a>
      <Header />
      <main id="main" className="min-h-screen"><Outlet /></main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}
