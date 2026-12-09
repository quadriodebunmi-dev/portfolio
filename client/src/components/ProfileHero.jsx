import { Link } from 'react-router-dom';
import { socialIcon } from './Icons.jsx';
import Media from './Media.jsx';

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

export default function ProfileHero({ profile }) {
  const socials = profile.socialLinks || [];
  return (
    <section className="page grid items-center gap-8 py-7 md:gap-12 md:py-[60px] lg:grid-cols-[1.25fr_0.5fr] lg:gap-5">
      {/* Text: second on small screens, first on lg+ */}
      <div className="order-2 text-center lg:order-1 lg:text-left">
        <p className="text-base text-muted md:text-lg">{profile.title}</p>
        <h2 className="mt-1 text-2xl md:text-[length:inherit]">{profile.name}</h2>
        {profile.shortBio && (
          <p className="prose-measure mx-auto mt-4 text-base leading-relaxed md:mt-6 md:text-xl lg:mx-0">
            {profile.shortBio}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:mt-9 lg:justify-start">
          <Link to="/hire-me" className="btn btn-primary">Hire me</Link>
          <Link to="/projects" className="btn btn-ghost">Explore projects</Link>
        </div>
        {socials.length > 0 && (
          <ul className="mt-6 flex justify-center gap-3 md:mt-8 lg:justify-start" aria-label="Social profiles">
            {socials.map((s) => {
              const Icon = socialIcon(s.label);
              return (
                <li key={s.url}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-10 w-10 items-center justify-center rounded-sm border border-line text-ink hover:border-primary hover:text-primary"
                  >
                    <Icon />
                    <span className="sr-only">{s.label} (opens in a new tab)</span>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Image: first on small screens, second on lg+ */}
      <div className="relative order-1 mx-auto aspect-square w-full max-w-[160px] sm:max-w-[220px] md:max-w-xs lg:order-2 lg:max-w-sm">
        {/* offset outline circle behind */}
        <div
          className="absolute inset-0 translate-x-2 translate-y-2 rounded-full md:translate-x-3 md:translate-y-3"
          aria-hidden="true"
        />

        {/* main round image */}
        <div className="relative h-full w-full overflow-hidden rounded-full bg-surface">
          {profile.profileImage ? (
            <Media
              src={profile.profileImage}
              alt={`Portrait of ${profile.name}`}
              width="440"
              height="440"
              loading="eager"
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