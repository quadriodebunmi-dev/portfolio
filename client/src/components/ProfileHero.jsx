import { Link } from 'react-router-dom';
import { socialIcon } from './Icons.jsx';

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

export default function ProfileHero({ profile }) {
  const socials = profile.socialLinks || [];
  return (
    <section className="page grid items-center gap-12 py-7 md:py-[60px] lg:grid-cols-[1.25fr_0.5fr] lg:gap-5">
      <div>
        <p className="text-lg text-muted">{profile.title}</p>
        <h2 className="mt-1">{profile.name}</h2>
        {profile.shortBio && <p className="prose-measure mt-6 text-xl leading-relaxed">{profile.shortBio}</p>}
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <Link to="/hire-me" className="btn btn-primary">Hire me</Link>
          <Link to="/projects" className="btn btn-ghost">Explore projects</Link>
        </div>
        {socials.length > 0 && (
          <ul className="mt-8 flex gap-3" aria-label="Social profiles">
            {socials.map((s) => {
              const Icon = socialIcon(s.label);
              return (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex h-10 w-10 items-center justify-center rounded-sm border border-line text-ink hover:border-primary hover:text-primary">
                    <Icon /><span className="sr-only">{s.label} (opens in a new tab)</span>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="relative mx-auto aspect-square w-full max-w-[160px] sm:max-w-[220px] md:max-w-xs lg:max-w-sm">
        {/* offset outline circle behind */}
        <div
          className="absolute inset-0 translate-x-2 translate-y-2 rounded-full border-primary md:translate-x-3 md:translate-y-3"
          aria-hidden="true"
        />

        {/* main round image */}
        <div className="relative h-full w-full overflow-hidden rounded-full bg-surface ">
          {profile.profileImage ? (
            <img
              src={profile.profileImage}
              alt={`Portrait of ${profile.name}`}
              width="440"
              height="440"
              fetchpriority="high"
             className="h-full w-full rotate-[38deg] translate-x-4 scale-[1.25] object-cover transition duration-300 md:scale-[1.25] md:translate-x-6"
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center font-display text-6xl text-primary/70 md:text-8xl"
              role="img"
              aria-label="Portrait placeholder"
            >
              {initials(profile.name)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}