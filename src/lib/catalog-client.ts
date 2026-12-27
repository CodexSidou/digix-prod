import type { Product } from '@/types';

export function findVariant(
  products: Product[],
  variantId: string
): { product: Product; variant: Product['variants'][number] } | null {
  for (const product of products) {
    const variant = product.variants.find((v) => v.id === variantId);
    if (variant) return { product, variant };
  }
  return null;
}
