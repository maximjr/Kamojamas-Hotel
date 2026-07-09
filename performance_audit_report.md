# KAMOJAMAS VILLA HOTEL & SUITE
## ENTERPRISE PERFORMANCE FORENSIC REPORT

### 1. PERFORMANCE PROFILE
**Observations:**
- **Initial JavaScript Bundle**: Extremely heavy (`index-Bj0bm4S8.js` at ~929 KB, uncompressed).
- **Admin Chunk**: Monolithic bundle (`Admin-B3SwNjct.js` at ~835 KB, uncompressed).
- **Time To Interactive (TTI) Risk**: Eager initialization of Firebase (`auth`, `firestore`) severely blocks the main thread during initial page load.
- **Cumulative Layout Shift (CLS) Risk**: Heavy reliance on generic `<img />` tags without explicit `width` or `aspect-ratio` attributes causes shifting during render.

### 2. ROUTE ANALYSIS
- **Homepage (`/`)**: Currently loads heavy third-party dependencies synchronously because components like `GuestMessagingWidget` are not lazy-loaded globally in `App.tsx`.
- **Admin Dashboard (`/admin`)**: Single monolithic route structure. Loading the Admin dashboard pulls in all Recharts components, messaging systems, and data-grid logic immediately.
- **Data Hydration**: Navigating routes forces re-fetches for certain collections instead of utilizing optimistic caching.

### 3. IMAGE AUDIT
- **Format**: All Unsplash images are using default formatting (`auto=format`). Explicitly appending `&fm=webp` or `&fm=avif` would reduce payloads significantly.
- **Sizing**: Hardcoded `w=2000` parameters are universally used across hero banners and standard content cards. This forces mobile users to download 4K desktop assets.
- **Responsive Handling**: Missing `<picture>` or `srcSet` implementations for resolution switching.
- **Lazy Loading**: `OptimizedImage.tsx` enforces `loading="lazy"`, but many core components (`RoomsTab.tsx`, `Restaurant.tsx`) use bare `<img>` tags directly.

### 4. FIREBASE AUDIT
- **Initialization**: `src/lib/firebase.ts` evaluates eagerly.
- **Aggressive Realtime Listeners**: The `Admin.tsx` dashboard aggressively sets up six simultaneous `onSnapshot` listeners immediately on mount (`reservations`, `users`, `userActivityLogs`, `activeVisitors`, `dashboardStats`, `notifications`). 
  - **Bottleneck**: If a user is just viewing the "Overview" tab, the client still subscribes and streams data for "Logs", "Users", and "Visitors", wasting severe read quotas and memory.
- **Inefficient Queries**: `useRooms` requests the entire `rooms` collection simultaneously rather than paginating.

### 5. REACT AUDIT
- **Re-rendering Bottlenecks**: Heavy analytical widgets inside the Admin panel (e.g., `OccupancyAnalytics.tsx`, `RevenueAnalytics.tsx`) lack `React.memo()`. Any global state change causes deep reconciliation of expensive SVG-based Recharts.
- **Context Pollution**: `AuthContext.tsx` bundles raw user state without split providers, causing any child component consuming auth to re-render when non-critical metadata updates.
- **Suspense Barriers**: The application lacks granular Suspense boundaries, utilizing a single global `PageSkeleton` instead of micro-loaders for widgets.

### 6. VITE & ROLLUP AUDIT
- **Rolldown Chunking Failure**: The migration to Vite v8 (Rolldown engine) broke the previous static `manualChunks` object configuration. Consequently, chunking reverted to a default split, resulting in the massive 929KB `index` bundle encompassing React, Framer Motion, and Firebase natively.
- **Tree Shaking**: Import statements from modules like `lucide-react` and `recharts` must be verified to ensure they aren't defeating tree-shaking mechanisms.

### 7. THIRD-PARTY AUDIT
- **Unsplash Assets**: Over-utilized as primary blocking assets.
- **Google Fonts**: Pre-connected but lacking `swap` verification across all stylistic weights.
- **Recharts & Framer Motion**: Represent the largest non-React UI payload. Currently not split aggressively enough from the main vendor chunk.

### 8. OPTIMIZATION PRIORITY LIST (ACTION PLAN)
1. **[CRITICAL] Refactor Vite Bundle Strategy**: Implement a functional `manualChunks` strategy compatible with Vite v8 / Rolldown to cleanly isolate `vendor-react`, `vendor-firebase`, `vendor-charts`, and `vendor-motion`.
2. **[CRITICAL] Lazy-Load Global Widgets**: Wrap `GuestMessagingWidget` and secondary global providers in React `lazy()` to decouple Firebase from the initial FCP render path.
3. **[HIGH] Granular Admin Listeners**: Refactor `Admin.tsx` to only establish `onSnapshot` listeners for the *currently active tab* rather than mounting all listeners universally.
4. **[HIGH] Responsive WebP Images**: Append `&fm=webp&q=75` to all Unsplash URLs and implement `srcSet` for `w=600`, `w=1200`, and `w=2000` breakpoints.
5. **[MEDIUM] Component Memoization**: Wrap all Recharts components and heavy Data Tables in `React.memo` with proper `useMemo` prop stabilization.
6. **[MEDIUM] CLS Hardening**: Enforce `aspect-ratio` utility classes on all image wrappers (e.g., `aspect-[4/3]`, `aspect-video`).
