---
name: Storefront UI
description: Design, audit, and improve the Abay Garment buyer storefront UI (React 18 + Tailwind + shadcn/Radix + Redux Toolkit) with a conversion-focused e-commerce checklist. Use for storefront layout, product cards, product details, cart, search, header/footer, empty/loading states, accessibility, and planning storefront features.
---

# Storefront UI (Abay Garment)

Use this skill for any buyer-facing UI work in `client/src` (mostly `pages/shopping-view`,
`components/shopping-view`, `components/common`, `components/ui`). Staff dashboards are out of
scope unless the task explicitly includes them.

## Ground rules

- Follow `AGENTS.md`: no new dependencies, no drive-by refactors, keep API response shapes,
  never trust client-side userId/role/price/total.
- Use Tailwind tokens (`bg-background`, `text-foreground`, `text-muted-foreground`, `border`,
  `bg-card`, `text-primary`) plus `dark:` variants. The repo also has legacy `.dark .bg-white`
  overrides in `src/index.css`; prefer semantic tokens for new code.
- Use existing shadcn/Radix primitives from `@/components/ui/*` (Button, Card, Badge, Dialog,
  Sheet, Input, Label, Separator, Skeleton, Tabs, DropdownMenu) and `lucide-react` icons.
- Use `getEffectivePrice(item)` and `formatPrice(value)` from `@/lib/utils` for prices.
- Redux slices live in `src/store/shop/*`; prefer existing thunks and state keys.
- Test artifacts: run `npm run lint` and `npm run build` in `client/` when done.
  Lint allows warnings, not errors.

## Storefront design language

- Brand: trustworthy garment manufacturer/retailer in Ethiopia. Primary action color is blue
  (`blue-600` / `blue-700`), neutral surfaces, clear pricing in Ethiopian Birr (`Br`).
- Surfaces: white cards on `gray-50`/`slate-50` page background, subtle border + shadow,
  rounded-xl/2xl, consistent horizontal padding via `container mx-auto px-4`.
- Cards must work from 360px mobile up to 1440px desktop. Avoid fixed viewport heights that
  clip content; use responsive grids: 1 col mobile, 2 sm, 3 md, 4 lg.
- Always define: default, hover, focus-visible, active, disabled, loading, empty, error states.

## Page audit checklist (run before and after changes)

1. Header/nav: sticky, single row on desktop, usable Sheet menu on mobile, accessible names,
   active page indication, cart + wishlist counts, visible high-contrast sign in/up actions.
2. Hero/carousel: never render an empty gray box when there are no slides; guard modulo by
   length; autoplay >= 5s; pause on hover/focus; honor `prefers-reduced-motion`; accessible
   prev/next labels and slide indicators; inactive slides `aria-hidden`.
3. Product listing content: the home page must show real products (`productList` from
   `fetchAllFilteredProducts`) with loading skeletons, empty state, and pagination. Watch for
   hardcoded store names that do not exist in the API (`storeProducts` is an array, not a
   map of store name -> products).
4. Product tile: image (lazy, fallback), badges (out of stock, low stock, discount %),
   wishlist toggle (stopPropagation, aria-pressed), clickable title/image with keyboard
   support, category/brand, formatted effective + original price, rating (use
   `product.averageReview` when global feedback is not loaded), add-to-cart button that
   respects out-of-stock and in-flight state.
5. Product details dialog: visible close control (DialogContent already renders one), price
   hierarchy (sale price emphasized, original struck-through), stock chip, rating summary,
   review form requires both rating (1-5) and comment, clear stock-limit messages.
6. Search: debounced input, clear button, loading state, result count, helpful empty state,
   clear stale results when the keyword is emptied, URL stays shareable.
7. Cart/checkout: quantity steppers with stock limits, item removal, subtotal/total,
   disabled checkout when stock problems exist, clear next step (Chapa payment).
8. Account: sections reflected in URL (`?section=`), mobile shows menu first then content,
   desktop has a sensible default section (orders), visible heading.
9. Accessibility: buttons for actions, links for navigation, labels for inputs, `aria-label`
   on icon-only buttons, visible focus rings, sufficient color contrast (no white text on
   light blue), semantic headings in order, `alt` text on images.
10. Dark mode: check text, cards, borders, badges, chips, empty states, and the theme toggle
    (currently `DarkModeToggle` is only mounted for authenticated users in `App.jsx`).

## Feature backlog ideas (high value, low risk first)

- Product listing page (`/shop/products` or `/shop/listing`) with category, price, brand,
  sort, pagination, and URL-synced filters (backend already supports category/brand/sortBy/page).
- Quick add-to-cart on product cards + toast action "View cart".
- Cart drawer: free-shipping/order summary, saved-for-later, empty state with CTA.
- Search suggestions/recent searches, category chips on empty search.
- Wishlist count badge in header + "move to cart" on wishlist items.
- Recently viewed products and related products in the product details dialog.
- Skeleton loaders instead of plain "Loading..." text across storefront pages.
- Checkout progress indicator (Cart -> Address -> Payment -> Confirmation) and compact header.
- Order tracking timeline in buyer order details.
- Mobile sticky bottom nav (Home, Search, Cart, Account).

## Anti-patterns seen in this repo

- Hardcoded `storeProducts["azezo"]` / `["maraki"]` store sections that never render.
- `setInterval` carousels that divide by `featureImageList.length` without guarding zero.
- Button text with low contrast (`text-white` on `bg-blue-300`, `text-blue-300` on white).
- Icon-only controls without visible labels where meaning is ambiguous (two cart icons).
- Raw numbers rendered as `Br{price}` without thousands separators.
- `window.location.href = ...` or other side effects inside React render.
- Fetching the same data in two mounted header copies on mobile (desktop + sheet).
