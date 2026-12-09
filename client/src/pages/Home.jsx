import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useSeo } from '../hooks/useSeo.js';
import { useGrid } from '../hooks/useGrid.js';
import Products from './Products.jsx';
import OrbitStack from './orbitstack.jsx';
import Support from './Support.jsx';
import HireMe from './HireMe.jsx';
import Contact from './Contact.jsx';
import ProfileHero from '../components/ProfileHero.jsx';
import ToolsMarquee from '../components/ToolsMarquee.jsx';
import StatsBar from '../components/StatsBar.jsx';
import ProjectCard from '../components/ProjectCard.jsx';
import CertificatesSection from '../components/CertificatesSection.jsx';
import { LoadingState, ErrorState } from '../components/States.jsx';

export default function Home() {
  const { profile, loading, error } = useSite();
  const { data } = useFetch('/projects?featured=true');
  const grid = useGrid('projects');
  useSeo({ description: profile?.shortBio, image: profile?.profileImage });
  if (loading) return <LoadingState />;
  if (error || !profile) return <div className="page"><ErrorState error={error} onRetry={() => window.location.reload()} /></div>;
  const featured = (data?.items || []).slice(0, Math.max(3, grid.columns.desktop)); // at least one full row
  return (
    <>
      <ProfileHero profile={profile} />
      <ToolsMarquee />
      <OrbitStack />
      {featured.length > 0 && (
        <section className="section">
          <div className="page">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <h2>Selected work</h2>
              <Link to="/projects" className="font-medium">See all projects</Link>
            </div>
            <div className={grid.className}>
              {featured.map((p) => <ProjectCard key={p._id} project={p} />)}
            </div>
          </div>
        </section>
      )}

      <CertificatesSection />

      <StatsBar stats={profile.stats} />

        <Products kind="ebooks" />
        <Products kind="source-codes" />
        <Support />
        
        <Contact />
      <section className="bg-surface">
        <div className="page flex flex-col items-start justify-between gap-6 py-14 md:flex-row md:items-center">
          <h2 className="max-w-xl">Have something to build? Let’s talk about it.</h2>
          <Link to="/hire-me" className="btn btn-primary">Hire me</Link>
        </div>
      </section>

    
    </>
  );
}
