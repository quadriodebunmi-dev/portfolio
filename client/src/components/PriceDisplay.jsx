import { formatNaira } from '../utils/format.js';

export default function PriceDisplay({ product, large = false }) {
  const discounted = product.effectivePrice < product.price;
  return (
    <span className={large ? 'text-2xl font-medium' : 'font-medium'}>
      {formatNaira(product.effectivePrice)}
      {discounted && (
        <span className="ml-2 text-sm font-normal text-muted line-through">
          <span className="sr-only">Original price </span>
          {formatNaira(product.price)}
        </span>
      )}
    </span>
  );
}
