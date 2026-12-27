export type Currency = 'EUR' | 'USD' | 'DZD';
export type ProductStatus = 'active' | 'draft' | 'archived';
export type Platform = 'PC' | 'Steam' | 'Xbox' | 'PlayStation' | 'Mobile' | 'Cross-platform';
export type Region = 'GLOBAL' | 'EU' | 'US' | 'MENA' | 'DZ';
export type SupplierAdapterKind = 'manual' | 'xsolla' | 'digital_codes' | 'exudos' | 'wasmou' | 'muwarid';
export type SupplierStatus = 'healthy' | 'degraded' | 'down' | 'unconfigured';

export interface Category { id: string; name: string; slug: string; description: string; icon: string; }
export interface ProductVariant { id: string; productId: string; label: string; sku: string; region: Region; currency: Currency; retailPriceMinor: number; compareAtMinor?: number; stockCount: number; deliveryType: 'instant' | 'manual'; }
export interface Product { id: string; name: string; slug: string; description: string; image: string; categoryId: string; platform: Platform; regions: Region[]; status: ProductStatus; featured: boolean; activationInstructions: string; tags: string[]; variants: ProductVariant[]; }
export type OrderStatus = 'PENDING'|'PAYMENT_PROCESSING'|'PAID'|'SUPPLIER_CHECK'|'PURCHASING'|'PURCHASE_FAILED'|'FULFILLMENT_PENDING'|'FULFILLED'|'DELIVERED'|'REFUND_PENDING'|'REFUNDED'|'CANCELLED'|'MANUAL_REVIEW';
export type PaymentStatus = 'pending'|'processing'|'succeeded'|'failed'|'refunded';
export type PaymentProvider = 'chargily';
export interface CartItem { variantId: string; productId: string; quantity: number; }
export interface OrderItem { id: string; orderId: string; productId: string; variantId: string; productName: string; variantLabel: string; quantity: number; unitPriceMinor: number; currency: Currency; region: Region; }
export interface Order { id: string; reference: string; userId: string; status: OrderStatus; currency: Currency; subtotalMinor: number; feesMinor: number; totalMinor: number; paymentProvider: PaymentProvider; paymentStatus: PaymentStatus; idempotencyKey: string; createdAt: string; updatedAt: string; items: OrderItem[]; statusHistory: { status: OrderStatus; at: string; note: string }[]; supplierTransactionRef?: string; delivery?: DeliveryRecord; }
export interface DeliveryRecord { id: string; orderId: string; deliveredAt: string; revealCount: number; maxReveals: number; maskedPreview: string; }
export interface SupplierOffer { id: string; supplierId: string; supplierName: string; productId: string; variantId: string; supplierSku: string; region: Region; costMinor: number; currency: Currency; stock: number; reliabilityScore: number; avgDeliverySeconds: number; enabled: boolean; }
export interface Supplier { id: string; name: string; slug: string; adapter: SupplierAdapterKind; enabled: boolean; status: SupplierStatus; reliabilityScore: number; supportsRefund: boolean; notes: string; }
export interface PurchaseDecision { selected: (SupplierOffer & { netMinor: number; score: number; reason: string }) | null; ranked: Array<SupplierOffer & { netMinor: number; score: number; reason: string }>; reason: string; blocked: boolean; }
export interface UserProfile { id: string; email: string; name: string; role: 'customer'|'support'|'manager'|'super_admin'; createdAt: string; }
export interface AuditLog { id: string; actorId: string; actorEmail: string; action: string; resourceType: string; resourceId: string; detail: string; createdAt: string; }
export interface SupportTicket { id: string; userId: string; orderId?: string; subject: string; message: string; status: 'open'|'pending'|'resolved'|'closed'; createdAt: string; }
