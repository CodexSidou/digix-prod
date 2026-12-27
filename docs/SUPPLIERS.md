# Supplier Integration

DIGIX only purchases from **authorized suppliers**. The live fulfillment path is manual.

## Current adapters

Defined in `src/lib/supplier-adapters.ts`:

| Adapter | Status | Notes |
|---|---|---|
| `manual` | Live | Operator purchases from an authorized source and records the key in Admin → Orders. |
| `xsolla` | Not connected | Declared name only. No endpoints invented. Requires official docs + approved credentials. |
| `digital_codes` | Not connected | Declared name only. No endpoints invented. Requires official docs + approved credentials. |

`ManualSupplierAdapter.supportsAutoPurchase` is `false`. Paid orders select an eligible offer via SmartBuy and are moved to `FULFILLMENT_PENDING` / `MANUAL_REVIEW` with an operator note.

## Manual fulfillment flow

1. Customer pays via Chargily Pay; webhook confirms payment.
2. SmartBuy checks enabled offers (region/currency/stock/margin/limits).
3. Order becomes fulfillment-pending/manual-review (no automatic supplier API call).
4. Operator buys the code from the selected authorized supplier.
5. Operator records the delivered key in **Admin → Orders → Fulfill manually** (optional supplier reference).
6. DIGIX encrypts the key (AES-256-GCM), stores masked preview, records a supplier-purchase ledger entry (estimated cost from cheapest enabled offer), and marks order delivered.
7. Customer reveals key in Account → Library/Order detail (max 3 reveals, audited).

## Adding a real supplier adapter

1. Obtain official API documentation, sandbox access and merchant approval.
2. Do not invent endpoints, auth schemes, payloads or webhook formats.
3. Implement an adapter that satisfies the project's supplier adapter interface and set `supportsAutoPurchase` only when real credentials + idempotent purchase flow are implemented.
4. Store credentials in server-side secrets; never expose them to the browser.
5. Make purchases idempotent and reconcile uncertain states before retrying.
6. Add contract tests against the supplier sandbox.
7. Update SmartBuy/orchestrator only after the adapter is proven safe.

## Safety rules

- Never purchase from unauthorized suppliers or scrape consumer marketplaces.
- Never execute purchases when contribution is below minimum margin or order/limit checks fail.
- Respect emergency stop, max order amount and daily purchasing limit.
- Only authorized admins can enable automation or fulfill/refund orders; actions are audited.