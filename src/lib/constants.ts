export const APP_NAME = 'DIGIX';
export const TAGLINE = 'PLAY. BUY. UNLOCK.';

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  PAYMENT_PROCESSING: 'Awaiting payment',
  PAID: 'Paid',
  SUPPLIER_CHECK: 'Checking supplier',
  PURCHASING: 'Purchasing',
  PURCHASE_FAILED: 'Purchase failed',
  FULFILLMENT_PENDING: 'Fulfillment pending',
  FULFILLED: 'Fulfilled',
  DELIVERED: 'Delivered',
  REFUND_PENDING: 'Refund pending',
  REFUNDED: 'Refunded',
  CANCELLED: 'Cancelled',
  MANUAL_REVIEW: 'Manual review'
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  processing: 'Processing',
  succeeded: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded'
};

export const SUPPORT_TICKET_STATUS_LABELS: Record<string, string> = {
  open: 'Open',
  pending: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed'
};
