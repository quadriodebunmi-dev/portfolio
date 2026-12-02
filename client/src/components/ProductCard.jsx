import { Link } from 'react-router-dom';
import PriceDisplay from './PriceDisplay.jsx';
import ImageSlider, { galleryImages } from './ImageSlider.jsx';

export default function ProductCard({ product, basePath }) {
  return (
    <article className="card card-hover flex h-full flex-col overflow-hidden">
      <ImageSlider
        images={galleryImages(product)}
        alt={product.title}
          autoPlay
        ratio="aspect-[4/3]"
        fallback={<div className="flex aspect-[4/3] items-center justify-center bg-surface px-6 text-center font-display text-2xl text-primary/80" aria-hidden="true">{product.title}</div>}
      />
      <div className="flex flex-1 flex-col p-5">
        <h3>
          <Link to={`${basePath}/${product.slug}`} className="text-ink no-underline hover:text-primary">{product.title}</Link>
        </h3>
        {product.description && <p className="mt-2 line-clamp-3 text-[0.97rem] text-muted">{product.description}</p>}
        <div className="mt-auto flex items-center justify-between pt-5">
          <PriceDisplay product={product} />
          <Link to={`${basePath}/${product.slug}`} className="btn btn-ghost btn-sm">View details</Link>
        </div>
      </div>
    </article>
  );
}
