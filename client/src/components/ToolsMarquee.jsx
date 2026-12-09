import { useFetch } from '../hooks/useFetch.js';
import Media from './Media.jsx';

const MIN_ITEMS_PER_GROUP = 14;

function ToolItem({ tool }) {
  const inner = (
    <>
      {tool.logo && <Media src={tool.logo} alt="" width="32" height="32" className="h-8 w-8 object-contain" />}
      <span className="text-[0.95rem] font-medium text-ink">{tool.name}</span>
    </>
  );
  return tool.website ? (
    <a href={tool.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 whitespace-nowrap no-underline" aria-label={`${tool.name} (opens in a new tab)`}>{inner}</a>
  ) : (
    <span className="flex items-center gap-3 whitespace-nowrap">{inner}</span>
  );
}

export default function ToolsMarquee() {
  const { data } = useFetch('/tools');
  const tools = data?.items || [];
  if (!tools.length) return null;

  // Repeat the list until a group is wider than most screens, then render two identical groups.
  // The track slides by exactly one group, so the loop boundary is seamless and no logo is awkwardly cut or doubled.
  const group = Array.from({ length: Math.ceil(MIN_ITEMS_PER_GROUP / tools.length) }, () => tools).flat();
  const duration = Math.max(30, group.length * 3);

  return (
    <section aria-label="Tools and technologies" className="border-y border-line bg-white py-8">
      <div className="marquee" style={{ '--marquee-duration': `${duration}s` }}>
        <div className="marquee-track">
          <ul className="marquee-group">
            {group.map((t, i) => (
              <li key={`a-${t._id}-${i}`}><ToolItem tool={t} /></li>
            ))}
          </ul>
          <ul className="marquee-group" aria-hidden="true">
            {group.map((t, i) => (
              <li key={`b-${t._id}-${i}`}><span className="flex items-center gap-3 whitespace-nowrap">{t.logo && <Media src={t.logo} alt="" width="32" height="32" className="h-8 w-8 object-contain" />}<span className="text-[0.95rem] font-medium">{t.name}</span></span></li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
