import type { Category } from '../wix/storefront/types';

/**
 * Where the header, footer and home rows send shoppers until category pages exist: the three
 * genders plus the two merchandising rows on Home.
 */
export interface NavHrefs {
  MEN: string;
  WOMEN: string;
  KIDS: string;
  NEW_ARRIVALS: string;
  POPULAR: string;
}

/**
 * Build the category destinations from live Wix categories. The shop page owns category
 * filtering today, so every link opens it with the category id in the address (shareable and
 * reload-safe); an unknown category falls back to the unfiltered shop.
 */
export function buildNavHrefs(categories: Category[]): NavHrefs {
  const href = (slug: string): string => {
    const category = categories.find((item) => item.slug === slug);
    return category ? `/shop?category=${encodeURIComponent(category.id)}` : '/shop';
  };
  return {
    MEN: href('men'),
    WOMEN: href('women'),
    KIDS: href('kids'),
    NEW_ARRIVALS: href('new-arrivals'),
    POPULAR: href('popular'),
  };
}
