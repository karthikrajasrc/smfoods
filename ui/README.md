# SM Foods Shopify storefront

The React/Vite storefront reads catalog and store content directly from Shopify's public Storefront API. Cart mutations use Shopify's Storefront Cart API, and checkout is completed on Shopify. The frontend does not call a custom API, require Render, or use Shopify Admin API credentials.

## Local setup

Copy `.env.example` to `.env.local` and set the public Storefront API values:

```dotenv
VITE_SHOPIFY_STORE_DOMAIN=mkahfa-vt.myshopify.com
VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN=
VITE_SHOPIFY_API_VERSION=
```

Use only a public Storefront access token intended for browser use. Never put an Admin API token, private Storefront token, or other secret in a `VITE_` variable. The API version must be a currently supported stable `YYYY-MM` version.

Run the frontend from `ui`:

```sh
npm install
npm run dev
npm run build
```

## Shopify content and configuration

- **Products and categories:** Create and publish products and collections in Shopify Admin. Collections published to the Online Store appear as categories; the collection image is used as the category icon. Products, variants, prices, and availability come from the Storefront API. The category list and navigation are not hardcoded.
- **Homepage banners:** Create `homepage_banner` metaobjects with `title`, `is_active`, `position`, `desktop_image`, `mobile_image`, and optional `redirect_url` fields. Enable storefront access on the definition and grant the public Storefront token the `unauthenticated_read_metaobjects` scope. Banner images should be Shopify file references.
- **Contact and social links:** Create storefront-accessible `contact_information` and `social_media_info` metaobject definitions, then publish an active entry for each. The contact definition uses `email`, `phone`, and `whatsapp` fields (and may include `address`); the social definition uses `instagram_url` and `facebook_url`. The storefront reads the first active entry for each type through the Storefront API. Contact details and social URLs have no hardcoded or backend fallback. The contact form opens the visitor's email application.
- **Policies:** Add the privacy, refund, shipping, and terms policies under Shopify Admin → Settings → Policies. The policy pages read the current policy text from the Storefront API.
- **Customer accounts and orders:** Enable Shopify customer accounts. The Account page links to Shopify's hosted customer account page, using the Storefront API `shop.customerAccountUrl` when available. If Shopify does not expose a hosted account URL distinct from the storefront domain, configure a customer-account domain in Shopify. No customer passwords or account data are stored by this frontend. Shopify provides order status through customer accounts and its confirmation or shipping emails.
- **Store administration:** Manage products, collections, category icons, inventory, banners, orders, discounts, payments, shipping, and business settings in Shopify Admin. The storefront's Admin page is only a link; it has no privileged Shopify access.

The only required frontend environment variables are the three public Storefront API values above. No API base URL, Render URL, Google sign-in client ID, or Admin API credential is used.

## Storefront behavior and limitations

- Shopify cart IDs are retained in browser storage, while Shopify is the authority for cart lines, current pricing, availability, shipping, taxes, discounts, payment, and order status.
- Checkout redirects to Shopify's hosted checkout. Product prices are displayed in INR; unsupported currency data is surfaced rather than silently converted.
- Customer sign-in, profile management, and order history are handled on Shopify's hosted customer account page. A custom authenticated account dashboard would require a separately configured Shopify Customer Account API integration; it is not implemented here.
- Contact-form messages are not submitted or stored by the storefront; the visitor's email application handles sending.

If Shopify Storefront configuration is missing or a Shopify request fails, the UI reports the error rather than falling back to legacy product, banner, authentication, checkout, or order data.
