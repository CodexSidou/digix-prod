import 'server-only';
import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  Category,
  Currency,
  Platform,
  Product,
  ProductStatus,
  ProductVariant,
  Region,
  Supplier,
  SupplierOffer,
  SupplierStatus,
  UserProfile
} from '@/types';
import { SUPABASE_SETUP_HINT } from './config';
import { logError } from './log';
import { getAdminClient } from './supabase/admin';
import { supplierManager } from './supplier-adapters';

export const FALLBACK_PRODUCT_IMAGE = 'https://placehold.co/800x1000/111827/A78BFA?text=DIGIX';

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
}

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  category_id: string;
  platform: string;
  regions: string[] | null;
  status: string;
  featured: boolean | null;
  activation_instructions: string | null;
  tags: string[] | null;
}

interface VariantRow {
  id: string;
  product_id: string;
  label: string;
  sku: string;
  region: string;
  currency: string;
  retail_price_minor: number | string;
  compare_at_minor: number | string | null;
  stock_count: number;
  delivery_type: string;
}

interface SupplierRow {
  id: string;
  name: string;
  slug: string;
  adapter: string;
  enabled: boolean;
  status: string;
  reliability_score: number;
  supports_refund: boolean;
  notes: string | null;
}

interface OfferRow {
  id: string;
  supplier_id: string;
  variant_id: string;
  supplier_sku: string;
  region: string;
  currency: string;
  cost_minor: number | string;
  stock: number;
  avg_delivery_seconds: number;
  enabled: boolean;
}

interface ProfileRow {
  id: string;
  email: string;
  display_name: string | null;
  role: string;
  created_at: string;
}

let cachedPublicClient: { url: string; key: string; client: SupabaseClient } | null = null;

function publicDb() {
  const admin = getAdminClient();
  if (admin) return admin;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error(SUPABASE_SETUP_HINT);
  if (!cachedPublicClient || cachedPublicClient.url !== url || cachedPublicClient.key !== key) {
    cachedPublicClient = {
      url,
      key,
      client: createSupabaseClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false }
      })
    };
  }
  return cachedPublicClient.client;
}

function db() {
  const client = getAdminClient();
  if (!client) throw new Error(SUPABASE_SETUP_HINT);
  return client;
}

function toCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? '',
    icon: row.icon ?? ''
  };
}

function toVariant(row: VariantRow): ProductVariant {
  return {
    id: row.id,
    productId: row.product_id,
    label: row.label,
    sku: row.sku,
    region: row.region as Region,
    currency: row.currency as Currency,
    retailPriceMinor: Number(row.retail_price_minor),
    compareAtMinor:
      row.compare_at_minor === null || row.compare_at_minor === undefined
        ? undefined
        : Number(row.compare_at_minor),
    stockCount: Number(row.stock_count),
    deliveryType: row.delivery_type === 'manual' ? 'manual' : 'instant'
  };
}

function toProduct(row: ProductRow, variants: VariantRow[]): Product {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? '',
    image: row.image_url || FALLBACK_PRODUCT_IMAGE,
    categoryId: row.category_id,
    platform: row.platform as Platform,
    regions: (row.regions ?? []) as Region[],
    status: row.status as ProductStatus,
    featured: Boolean(row.featured),
    activationInstructions: row.activation_instructions ?? '',
    tags: row.tags ?? [],
    variants: variants.map(toVariant)
  };
}

function toSupplier(row: SupplierRow): Supplier {
  return supplierManager.normalizeSupplier({
    id: row.id,
    name: row.name,
    slug: row.slug,
    adapter: row.adapter as Supplier['adapter'],
    enabled: Boolean(row.enabled),
    status: row.status as SupplierStatus,
    reliabilityScore: Number(row.reliability_score),
    supportsRefund: Boolean(row.supports_refund),
    notes: row.notes ?? ''
  });
}

export async function listCategories(): Promise<Category[]> {
  const { data, error } = await publicDb().from('categories').select('id, name, slug, description, icon').order('name');
  if (error) {
    logError('listCategories', error);
    throw new Error('Could not load categories from the database.');
  }
  return ((data ?? []) as CategoryRow[]).map(toCategory);
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const { data, error } = await publicDb()
    .from('categories')
    .select('id, name, slug, description, icon')
    .eq('slug', slug)
    .maybeSingle();
  if (error) {
    logError('getCategoryBySlug', error);
    throw new Error('Could not load the category from the database.');
  }
  return data ? toCategory(data as CategoryRow) : null;
}

export async function listProducts(options?: { includeInactive?: boolean }): Promise<Product[]> {
  const client = options?.includeInactive ? db() : publicDb();
  let query = client
    .from('products')
    .select(
      'id, name, slug, description, image_url, category_id, platform, regions, status, featured, activation_instructions, tags'
    )
    .order('created_at', { ascending: true });
  if (!options?.includeInactive) query = query.eq('status', 'active');

  const { data, error } = await query;
  if (error) {
    logError('listProducts', error);
    throw new Error('Could not load products from the database.');
  }
  const rows = (data ?? []) as ProductRow[];
  if (rows.length === 0) return [];

  const { data: variantData, error: variantError } = await client
    .from('product_variants')
    .select(
      'id, product_id, label, sku, region, currency, retail_price_minor, compare_at_minor, stock_count, delivery_type'
    )
    .in(
      'product_id',
      rows.map((r) => r.id)
    )
    .order('retail_price_minor', { ascending: true });
  if (variantError) {
    logError('listProducts.variants', variantError);
    throw new Error('Could not load product variants from the database.');
  }

  const variantsByProduct = new Map<string, VariantRow[]>();
  for (const variant of (variantData ?? []) as VariantRow[]) {
    const list = variantsByProduct.get(variant.product_id) ?? [];
    list.push(variant);
    variantsByProduct.set(variant.product_id, list);
  }
  return rows.map((row) => toProduct(row, variantsByProduct.get(row.id) ?? []));
}

export async function getProductBySlug(
  slug: string,
  options?: { includeInactive?: boolean }
): Promise<Product | null> {
  const client = options?.includeInactive ? db() : publicDb();
  let query = client
    .from('products')
    .select(
      'id, name, slug, description, image_url, category_id, platform, regions, status, featured, activation_instructions, tags'
    )
    .eq('slug', slug);
  if (!options?.includeInactive) query = query.eq('status', 'active');

  const { data, error } = await query.maybeSingle();
  if (error) {
    logError('getProductBySlug', error);
    throw new Error('Could not load the product from the database.');
  }
  if (!data) return null;

  const { data: variantData, error: variantError } = await client
    .from('product_variants')
    .select(
      'id, product_id, label, sku, region, currency, retail_price_minor, compare_at_minor, stock_count, delivery_type'
    )
    .eq('product_id', data.id)
    .order('retail_price_minor', { ascending: true });
  if (variantError) {
    logError('getProductBySlug.variants', variantError);
    throw new Error('Could not load product variants from the database.');
  }
  return toProduct(data as ProductRow, (variantData ?? []) as VariantRow[]);
}

export interface ResolvedVariant {
  product: Product;
  variant: ProductVariant;
}

/**
 * Resolves variant ids to their product + variant rows. Only variants of
 * active products are returned, so draft/archived products cannot be bought.
 */
export async function getVariantsByIds(ids: string[]): Promise<Map<string, ResolvedVariant>> {
  const result = new Map<string, ResolvedVariant>();
  const uniqueIds = [...new Set(ids)].filter(Boolean);
  if (uniqueIds.length === 0) return result;

  const { data: variantData, error: variantError } = await db()
    .from('product_variants')
    .select(
      'id, product_id, label, sku, region, currency, retail_price_minor, compare_at_minor, stock_count, delivery_type'
    )
    .in('id', uniqueIds);
  if (variantError) {
    logError('getVariantsByIds.variants', variantError);
    throw new Error('Could not load product variants from the database.');
  }
  const variants = (variantData ?? []) as VariantRow[];
  if (variants.length === 0) return result;

  const productIds = [...new Set(variants.map((v) => v.product_id))];
  const { data: productData, error: productError } = await db()
    .from('products')
    .select(
      'id, name, slug, description, image_url, category_id, platform, regions, status, featured, activation_instructions, tags'
    )
    .in('id', productIds)
    .eq('status', 'active');
  if (productError) {
    logError('getVariantsByIds.products', productError);
    throw new Error('Could not load products from the database.');
  }

  const productsById = new Map<string, ProductRow>();
  for (const row of (productData ?? []) as ProductRow[]) productsById.set(row.id, row);

  for (const variantRow of variants) {
    const productRow = productsById.get(variantRow.product_id);
    if (!productRow) continue;
    const variant = toVariant(variantRow);
    result.set(variant.id, { product: toProduct(productRow, [variantRow]), variant });
  }
  return result;
}

export async function listSuppliers(): Promise<Supplier[]> {
  const { data, error } = await db()
    .from('suppliers')
    .select('id, name, slug, adapter, enabled, status, reliability_score, supports_refund, notes')
    .order('name');
  if (error) {
    logError('listSuppliers', error);
    throw new Error('Could not load suppliers from the database.');
  }
  return ((data ?? []) as SupplierRow[]).map(toSupplier);
}

export async function listOffers(): Promise<SupplierOffer[]> {
  const { data, error } = await db()
    .from('supplier_offers')
    .select(
      'id, supplier_id, variant_id, supplier_sku, region, currency, cost_minor, stock, avg_delivery_seconds, enabled'
    )
    .order('cost_minor', { ascending: true });
  if (error) {
    logError('listOffers', error);
    throw new Error('Could not load supplier offers from the database.');
  }
  const rows = (data ?? []) as OfferRow[];
  if (rows.length === 0) return [];

  const [suppliers, variantData] = await Promise.all([
    listSuppliers(),
    db()
      .from('product_variants')
      .select('id, product_id')
      .in('id', [...new Set(rows.map((r) => r.variant_id))])
  ]);
  if (variantData.error) {
    logError('listOffers.variants', variantData.error);
    throw new Error('Could not load offer variants from the database.');
  }

  const supplierById = new Map(suppliers.map((s) => [s.id, s]));
  const productByVariant = new Map(
    ((variantData.data ?? []) as Array<{ id: string; product_id: string }>).map((v) => [v.id, v.product_id])
  );

  return rows.map((row) => {
    const supplier = supplierById.get(row.supplier_id);
    return {
      id: row.id,
      supplierId: row.supplier_id,
      supplierName: supplier?.name ?? 'Unknown supplier',
      productId: productByVariant.get(row.variant_id) ?? '',
      variantId: row.variant_id,
      supplierSku: row.supplier_sku,
      region: row.region as Region,
      costMinor: Number(row.cost_minor),
      currency: row.currency as Currency,
      stock: Number(row.stock),
      reliabilityScore: supplier?.reliabilityScore ?? 0,
      avgDeliverySeconds: Number(row.avg_delivery_seconds),
      enabled: Boolean(row.enabled)
    };
  });
}

export async function listProfiles(): Promise<UserProfile[]> {
  const { data, error } = await db()
    .from('profiles')
    .select('id, email, display_name, role, created_at')
    .order('created_at', { ascending: false });
  if (error) {
    logError('listProfiles', error);
    throw new Error('Could not load customer profiles from the database.');
  }
  return ((data ?? []) as ProfileRow[]).map((row) => ({
    id: row.id,
    email: row.email,
    name: row.display_name || row.email,
    role: row.role as UserProfile['role'],
    createdAt: row.created_at
  }));
}


