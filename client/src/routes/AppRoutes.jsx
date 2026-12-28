import { Route, Routes } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import Home from '../pages/Home';
import About from '../pages/About';
import Services, { ServiceDetail } from '../pages/Services';
import Portfolio from '../pages/Portfolio';
import ProjectDetail from '../pages/Portfolio/ProjectDetail';
import Blog, { BlogDetail } from '../pages/Blog';
import Faq from '../pages/Faq';
import Contact from '../pages/Contact';
import NotFound from '../pages/NotFound';

export default function AppRoutes({ Admin }) {
  return (
    <Routes>
      <Route path="/admin/*" element={<Admin />} />
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="services" element={<Services />} />
        <Route path="services/:slug" element={<ServiceDetail />} />
        <Route path="portfolio" element={<Portfolio />} />
        <Route path="portfolio/:slug" element={<ProjectDetail />} />
        <Route path="blog" element={<Blog />} />
        <Route path="blog/:slug" element={<BlogDetail />} />
        <Route path="faq" element={<Faq />} />
        <Route path="contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
