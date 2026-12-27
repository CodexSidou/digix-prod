export interface AdminLinkDef {
  href: string;
  label: string;
  permission: string;
}

export const ADMIN_LINKS: AdminLinkDef[] = [
  { href: '/admin', label: 'Overview', permission: 'orders.view' },
  { href: '/admin/orders', label: 'Orders', permission: 'orders.view' },
  { href: '/admin/products', label: 'Products', permission: 'products.manage' },
  { href: '/admin/suppliers', label: 'Suppliers', permission: 'suppliers.manage' },
  { href: '/admin/pricing', label: 'Pricing & SmartBuy', permission: 'pricing.manage' },
  { href: '/admin/customers', label: 'Customers', permission: 'orders.view' },
  { href: '/admin/transactions', label: 'Transactions', permission: 'orders.view' },
  { href: '/admin/audit', label: 'Audit logs', permission: 'audit.view' },
  { href: '/admin/settings', label: 'Automation settings', permission: 'pricing.manage' }
];
