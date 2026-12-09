import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout.jsx';
import Home from './pages/Home.jsx';
import Projects from './pages/Projects.jsx';
import ProjectDetail from './pages/ProjectDetail.jsx';
import Testimonials from './pages/Testimonials.jsx';
import Certificates from './pages/Certificates.jsx';
import Products from './pages/Products.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Support from './pages/Support.jsx';
import HireMe from './pages/HireMe.jsx';
import Contact from './pages/Contact.jsx';
import CheckoutStatus from './pages/CheckoutStatus.jsx';
import NotFound from './pages/NotFound.jsx';
import { LoadingState } from './components/States.jsx';

// The admin area is code-split so public visitors never download it.
const Admin = lazy(() => import('./pages/Admin/AdminRoutes.jsx'));

export default function App() {
  return (
    <Suspense fallback={<LoadingState />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="projects" element={<Projects />} />
          <Route path="projects/:slug" element={<ProjectDetail />} />
          <Route path="certificates" element={<Certificates />} />
          <Route path="testimonials" element={<Testimonials />} />
          <Route path="ebooks" element={<Products kind="ebooks" />} />
          <Route path="ebooks/:slug" element={<ProductDetail kind="ebooks" />} />
          <Route path="source-codes" element={<Products kind="source-codes" />} />
          <Route path="source-codes/:slug" element={<ProductDetail kind="source-codes" />} />
          <Route path="support" element={<Support />} />
          <Route path="hire-me" element={<HireMe />} />
          <Route path="contact" element={<Contact />} />
          <Route path="checkout/status" element={<CheckoutStatus />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="admin/*" element={<Admin />} />
      </Routes>
    </Suspense>
  );
}
