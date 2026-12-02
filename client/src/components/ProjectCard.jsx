import { Link } from 'react-router-dom';
import ImageSlider, { galleryImages } from './ImageSlider.jsx';

export default function ProjectCard({ project }) {
  return (
    <article className="card card-hover flex h-full flex-col overflow-hidden">
      <ImageSlider
        images={galleryImages(project)}
        alt={project.title}
        autoPlay
        ratio="aspect-[16/10]"
        fallback={
          <div className="flex aspect-[16/10] items-center justify-center bg-surface font-display text-4xl text-primary/70 object-cover" aria-hidden="true">
            {project.title.slice(0, 1)}
          </div>
        }
      />
      <div className="flex flex-1 flex-col p-5">
        <h3>
          <Link to={`/projects/${project.slug}`} className="text-ink no-underline hover:text-primary">
            {project.title}
          </Link>
        </h3>
        {project.description && <p className="mt-2 line-clamp-3 text-[0.97rem] text-muted">{project.description}</p>}
        {project.technologies?.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Technologies used">
            {project.technologies.slice(0, 6).map((t) => (
              <li key={t} className="badge">{t}</li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex gap-4 pt-5 text-sm font-medium">
          {project.liveUrl && <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">Live demo<span className="sr-only"> of {project.title} (opens in a new tab)</span></a>}
          {project.sourceUrl && <a href={project.sourceUrl} target="_blank" rel="noopener noreferrer">Source<span className="sr-only"> code of {project.title} (opens in a new tab)</span></a>}
          {project.slug &&   <Link to={`/projects/${project.slug}`} className="no-underline ">
          view details
          </Link>}
        </div>
      </div>
    </article>
  );
}
