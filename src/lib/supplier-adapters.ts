/**
 * Supplier integration registry.
 *
 * Real manual fulfillment is always available: an operator purchases from an
 * authorized supplier and records the delivered key in the admin panel.
 *
 * Automated API purchasing is only possible with an adapter built from the
 * supplier's official documentation and approved credentials.
 */
import type { Supplier, SupplierAdapterKind } from '@/types';
import { ExudosSupplierAdapter } from './exudos';
import { WasmouSupplierAdapter } from './wasmou';
import { MuwaridSupplierAdapter } from './muwarid';

export interface SupplierPurchaseInput {
  supplierName: string;
  supplierSku: string;
  orderReference: string;
  variantLabel: string;
  quantity: number;
}

export interface PurchaseResult {
  success: boolean;
  manual: boolean;
  transactionRef: string;
  deliveredSecret: string;
  message: string;
}

export interface SupplierAdapter {
  kind: SupplierAdapterKind;
  label: string;
  supportsAutoPurchase: boolean;
  purchase(input: SupplierPurchaseInput): Promise<PurchaseResult>;
}

export class ManualSupplierAdapter implements SupplierAdapter {
  readonly kind = 'manual' as const;
  readonly label = 'Manual fulfillment';
  readonly supportsAutoPurchase = false;

  async purchase(input: SupplierPurchaseInput): Promise<PurchaseResult> {
    return {
      success: false,
      manual: true,
      transactionRef: '',
      deliveredSecret: '',
      message: `Manual supplier: purchase ${input.variantLabel} x${input.quantity} for ${input.orderReference} from ${input.supplierName} and record the delivered key in Admin -> Orders.`
    };
  }
}

export class UnconfiguredApiSupplierAdapter implements SupplierAdapter {
  readonly supportsAutoPurchase = false;

  constructor(
    readonly kind: Exclude<SupplierAdapterKind, 'manual' | 'exudos' | 'wasmou' | 'muwarid'>,
    readonly label: string
  ) {}

  async purchase(): Promise<PurchaseResult> {
    return {
      success: false,
      manual: false,
      transactionRef: '',
      deliveredSecret: '',
      message: `${this.label} API is not connected. Build the adapter from official supplier documentation and approved credentials, or fulfill the order manually.`
    };
  }
}

export class SupplierManager {
  private adapters = new Map<SupplierAdapterKind, SupplierAdapter>();

  constructor() {
    this.register(new ManualSupplierAdapter());
    this.register(new ExudosSupplierAdapter());
    this.register(new WasmouSupplierAdapter());
    this.register(new MuwaridSupplierAdapter());
    this.register(new UnconfiguredApiSupplierAdapter('xsolla', 'Xsolla'));
    this.register(new UnconfiguredApiSupplierAdapter('digital_codes', 'Digital Codes'));
  }

  register(adapter: SupplierAdapter) {
    this.adapters.set(adapter.kind, adapter);
  }

  getByAdapter(adapter: string): SupplierAdapter {
    const known = this.adapters.get(adapter as SupplierAdapterKind);
    if (known) return known;
    return new UnconfiguredApiSupplierAdapter('xsolla', `Unsupported adapter "${adapter}"`);
  }

  isKnownAdapter(adapter: string): adapter is SupplierAdapterKind {
    return this.adapters.has(adapter as SupplierAdapterKind);
  }

  labelFor(adapter: string): string {
    return this.getByAdapter(adapter).label;
  }

  normalizeSupplier(row: Pick<Supplier, 'id' | 'name' | 'slug' | 'adapter' | 'enabled' | 'status' | 'reliabilityScore' | 'supportsRefund' | 'notes'>): Supplier {
    const adapter = this.isKnownAdapter(row.adapter) ? row.adapter : 'manual';
    return { ...row, adapter };
  }
}

export const supplierManager = new SupplierManager();
