import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(6).max(128)
});

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().email().max(254),
  password: z.string().min(8).max(128)
});

export const forgotPasswordSchema = z.object({
  email: z.string().email().max(254)
});

export const resetPasswordSchema = z.object({
  password: z.string().min(8).max(128)
});

export const checkoutSchema = z.object({
  idempotencyKey: z.string().min(8).max(80),
  region: z.enum(['GLOBAL', 'EU', 'US', 'MENA', 'DZ']),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1).max(64),
        quantity: z.number().int().min(1).max(10)
      })
    )
    .min(1)
    .max(20)
});

export const supportTicketSchema = z.object({
  subject: z.string().trim().min(3).max(120),
  orderReference: z.string().trim().max(40).optional().default(''),
  message: z.string().trim().min(10).max(4000)
});

export const automationSettingsSchema = z.object({
  autoPurchaseEnabled: z.boolean().optional(),
  emergencyStop: z.boolean().optional(),
  minProfitMarginPercent: z.number().min(0).max(90).optional(),
  maxOrderAmountMinor: z.number().int().min(100).max(100_000_000).optional(),
  dailyPurchasingLimitMinor: z.number().int().min(100).max(10_000_000_000).optional()
});

export const adminProductSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).max(120),
  description: z.string().trim().min(10).max(2000),
  categoryId: z.string().min(1).max(64),
  platform: z.enum(['PC', 'Steam', 'Xbox', 'PlayStation', 'Mobile', 'Cross-platform']),
  status: z.enum(['active', 'draft', 'archived']),
  featured: z.boolean()
});

export const refundActionSchema = z.object({
  orderId: z.string().min(1).max(64),
  action: z.enum(['request', 'approve', 'reconcile'])
});

export const fulfillOrderSchema = z.object({
  secret: z.string().trim().min(4).max(4096),
  supplierReference: z.string().trim().max(200).optional().default('')
});

export type CheckoutInputSchema = z.infer<typeof checkoutSchema>;
export type AutomationSettingsSchema = z.infer<typeof automationSettingsSchema>;
export type FulfillOrderInput = z.infer<typeof fulfillOrderSchema>;
