# Semjo19_florist — Online Ordering Website

A responsive ivory-and-champagne flower boutique storefront built for GitHub Pages.

## Included
- Responsive boutique homepage and bouquet catalogue
- Category filters
- Shopping bag with quantity controls
- Bouquet size options (Small / Medium / Large) in cart-ready data
- Checkout form: customer details, recipient details, greeting card, requested date, delivery / self pickup
- Order confirmation reference
- Supabase integration for persistent order submissions
- Admin login page (`admin.html`) with order listing and status updates
- Local demo mode for previewing the experience

## Important before accepting real orders
1. The sample bouquet names, photos and prices are placeholders. Replace them with your actual products, photos and prices in `app.js`.
2. Create a Supabase project.
3. Open `supabase-schema.sql` in Supabase SQL Editor and run it.
4. Copy the Supabase Project URL and anon/public key into `config.js`.
5. Never put a Supabase `service_role` key in this website or a public GitHub repository.
6. Create your admin login under Supabase Authentication → Users.
7. Copy the new user's UUID, then run this SQL in Supabase SQL Editor (replace the UUID):
   `insert into public.admin_users(user_id) values ('YOUR-AUTH-USER-UUID');`
8. Your admin page will be at `https://YOUR-GITHUB-USERNAME.github.io/semjo19-florist/admin.html`. Sign in with the admin email/password. Only users listed in `admin_users` can view or update orders.
9. Test an order yourself before sharing the website.

## Configure
Edit `config.js`:
```js
window.SEMJO_CONFIG = {
  supabaseUrl: "https://YOUR-PROJECT.supabase.co",
  supabaseAnonKey: "YOUR_SUPABASE_ANON_PUBLIC_KEY",
  whatsappNumber: "60123456789",
  currency: "RM",
  currencyLocale: "en-MY"
};
```
Use the anon/public key only. The database Row Level Security policy limits public access to order insertion.

## Publish with GitHub Pages
1. Create a **public** GitHub repository named `semjo19-florist`.
2. Upload all project files and folders from this package to the repository root. Do not upload the ZIP itself as the only file.
3. In repository Settings → Pages, choose **Deploy from a branch**.
4. Select branch `main` and folder `/ (root)`, then Save.
5. Wait for deployment. The site URL will be `https://YOUR-GITHUB-USERNAME.github.io/semjo19-florist/`.

## Admin setup
Create an Auth user in Supabase, then add that user's UUID to `public.admin_users` using the SQL command above. Do not expose admin credentials or service-role keys in the website.

## Current scope / honest limitations
- Checkout submits an order request; it does not collect payment. Confirm price, availability, delivery fee and payment with the customer separately.
- The admin page supports Supabase email/password login, viewing orders and updating order status. Admin access is restricted by the `admin_users` table.
- Delivery fee calculation, stock tracking, automated email/SMS, payment gateway and custom domain can be added after business rules are confirmed.
- If Supabase is not configured, demo orders are stored only in the visitor's browser and are NOT visible to the florist. Do not use demo mode for real orders.

## Customising products
In `app.js`, edit the `products` array. Each product has:
- `id`, `name`, `category`, `description`, `image`, `prices` and optional `tag`.
- `prices` should contain `Small`, `Medium` and `Large` amounts in RM.
