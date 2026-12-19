import { useEffect, useState } from 'react';
import {
  Cable,
  Cpu,
  ShieldCheck,
  Smartphone,
  Speaker,
  Wrench,
} from 'lucide-react';
import { ProductCategory } from '../types';
import { IMAGE_ASSETS, resolveProductImage } from '../data/panelCatalog';

interface ProductImageProps {
  src?: string;
  alt: string;
  category: ProductCategory;
  className?: string;
  eager?: boolean;
}

const DEFAULT_CATEGORY_IMAGES: Record<ProductCategory, string> = {
  panels: IMAGE_ASSETS.iphoneOled,
  accessories: IMAGE_ASSETS.earbuds,
  covers: IMAGE_ASSETS.covers,
  'speakers-mics': IMAGE_ASSETS.speakers,
  chargers: IMAGE_ASSETS.chargers,
  parts: IMAGE_ASSETS.parts,
};

function CategoryFallbackIcon({ category }: { category: ProductCategory }) {
  const cls = 'w-10 h-10 text-[#C9A24A]/75';
  switch (category) {
    case 'panels':
      return <Smartphone className={cls} />;
    case 'covers':
      return <ShieldCheck className={cls} />;
    case 'speakers-mics':
      return <Speaker className={cls} />;
    case 'chargers':
      return <Cable className={cls} />;
    case 'parts':
      return <Cpu className={cls} />;
    default:
      return <Wrench className={cls} />;
  }
}

export function ProductImage({
  src,
  alt,
  category,
  className = '',
  eager = false,
}: ProductImageProps) {
  const resolvedSrc = resolveProductImage(src) || DEFAULT_CATEGORY_IMAGES[category];
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (failed || !resolvedSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#101A30] text-[rgba(246,238,220,0.65)] p-4 text-center ${className}`}
      >
        <CategoryFallbackIcon category={category} />
        <span className="mt-2 text-xs font-medium line-clamp-2 max-w-[180px]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
      loading={eager ? 'eager' : 'lazy'}
      decoding={eager ? 'sync' : 'async'}
    />
  );
}
