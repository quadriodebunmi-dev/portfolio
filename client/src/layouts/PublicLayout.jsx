import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import ChatWidget from '../components/ChatWidget.jsx';
import { useSite } from '../context/SiteContext.jsx';

export default function PublicLayout() {
  const { settings } = useSite();
  const { pathname } = useLocation();
  const banner = settings?.site?.banner;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      {banner?.enabled && banner.text && (
        <div className="bg-primary px-4 py-2 text-center text-sm text-white">
          {banner.link ? <a href={banner.link} className="text-white underline">{banner.text}</a> : banner.text}
        </div>
      )}
      <Navbar />
      <main id="main" className="flex-1"><Outlet /></main>
      <ChatWidget/>
      <Footer />
    </div>
  );
}