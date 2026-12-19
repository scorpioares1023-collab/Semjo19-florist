SEMJO19_FLORIST — SECURE COMMERCE UPGRADE

This package is built against the currently connected GitHub repository files.
It adds:
1) Supabase Storage product image uploads.
2) Full order detail, order/payment status management and CSV export.
3) Sales analytics calculated from actual orders.
4) DuitNow QR instructions + receipt upload + admin manual verification.
5) RLS: public customers cannot select orders or update totals.
6) Server-side price calculation, idempotent order submission, and immutable item snapshots.

IMPORTANT: Run upgrade.sql in Supabase SQL Editor FIRST. It is designed to retain existing orders. Review SQL output for errors before deploying the website files.

Files to upload/replace in GitHub repository root:
- app.js (replace)
- admin.html (replace)
- admin.js (replace)
- admin.css (replace)
- styles-addition.css (new file; app.js loads it automatically)

Do not replace config.js, index.html or styles.css.

DuitNow setup:
- Sign in to Admin > Settings.
- Upload your own DuitNow QR image.
- Enter the exact recipient/payee name shown by your bank.
- Save settings. Customers will see the QR and amount after order submission.
- Customers upload a receipt; you verify it in Admin > Orders and change payment status to paid only after checking your bank account.

Product image upload:
- Admin > Products > Add/Edit product > choose an image file.
- Images are stored in the public semjo-product-images bucket.

Security notes:
- Never put a Supabase service_role key in config.js or any browser file.
- The customer order RPC reads live product prices from public.products and rebuilds item snapshots on the database.
- The public customer role has no direct SELECT/INSERT/UPDATE/DELETE permission on orders. New orders go through submit_semjo_order().
- Payment receipt bucket is private. Only admin users can read receipts; public users can upload only into the order UUID folder returned after order creation.
- Duplicate retries using the same idempotency UUID return the original order rather than creating another one.

Existing products:
- The current project already expects a public.products table with id, name, category, description, image, prices, tag, is_active, created_at and updated_at.
- If the products table has a different schema, stop and share the SQL error before changing it. Do not delete/recreate the table.

Before going live, test with a low-value test order and verify the receipt in your bank app. Do not treat an uploaded receipt as proof of cleared funds.

Known deployment boundary:
- The SQL migration and frontend files are supplied together, but this package does not execute SQL in your Supabase project automatically.
- The website code was syntax-checked with Node.js. A live end-to-end payment/order test still needs to be performed in your Supabase project after running the migration.
