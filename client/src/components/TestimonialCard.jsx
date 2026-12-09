import Media from './Media.jsx';

export default function TestimonialCard({ item }) {
  return (
    <figure className="card flex h-full flex-col p-6">
      <blockquote className="flex-1 font-display text-[1.2rem] leading-snug">“{item.content}”</blockquote>
      <figcaption className="mt-5 flex items-center gap-3 text-sm">
        {item.avatar ? (
          <Media src={item.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface font-medium text-primary" aria-hidden="true">{item.name.slice(0, 1)}</span>
        )}
        <span>
          <span className="block font-medium">{item.name}</span>
          <span className="text-muted">{[item.role, item.company].filter(Boolean).join(', ')}</span>
        </span>
      </figcaption>
    </figure>
  );
}
