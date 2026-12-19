SEMJO19_FLORIST — PRODUCT MANAGEMENT UPDATE

Files in this ZIP:
1. products-schema.sql — creates the Supabase products table, access rules, and imports the six current sample bouquets.
2. app.js — updates the customer shop to load active products from Supabase. Existing cart and checkout/order submission are retained.
3. admin.html — new admin workspace with Orders and Products tabs.
4. admin.js — product add/edit/hide/publish/delete, order management, readable CSV export.
5. admin.css — styles for the upgraded admin workspace.
6. README.txt — these instructions.

INSTALL IN THIS ORDER

STEP 1 — BACK UP
Download a copy of your current GitHub repository before replacing files.

STEP 2 — CREATE THE PRODUCTS TABLE
1. Open Supabase Dashboard → SQL Editor → New query.
2. Open products-schema.sql from this ZIP using a text editor.
3. Copy all SQL and paste it into Supabase SQL Editor.
4. Click Run.
This creates public.products and seeds the six existing sample bouquets. Existing products with matching IDs are not overwritten.

STEP 3 — REPLACE FILES IN GITHUB
Upload and replace these five files in the repository root:
- app.js
- admin.html
- admin.js
- admin.css
- (do not upload products-schema.sql as a website script; keep it as your setup reference if desired)
Do NOT replace config.js, index.html, styles.css, or your Supabase credentials.
Commit changes to the main branch.

STEP 4 — TEST
1. Wait for GitHub Pages to deploy.
2. Open the admin page and press Ctrl+Shift+R.
3. Sign in with your existing admin account.
4. Open Products → edit a bouquet → save.
5. Open the customer shop in a new tab and press Ctrl+Shift+R.
6. Confirm the edited product appears with the new price.

IMPORTANT
- Product changes are stored in Supabase, not just in your browser.
- Only active products appear in the customer shop.
- Hidden products remain in the admin list and can be published again.
- Existing orders and order items are not rewritten when a product is edited or deleted.
- Product image must be a publicly accessible https image URL.
- This uses your existing config.js anon/public key. Never put a Supabase service_role key in GitHub.
- If the admin page shows a permission/RLS error, confirm your existing admin user is in public.admin_users and that public.is_semjo_admin() exists. The SQL relies on that existing admin setup.
- Do not run the SQL repeatedly if you have made manual changes to the seed products; the seed uses ON CONFLICT DO NOTHING and will not overwrite existing rows.
