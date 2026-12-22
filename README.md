# ReviewsBookFrontend

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 17.3.8.

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The application will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory.

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via a platform of your choice. To use this command, you need to first add a package that implements end-to-end testing capabilities.

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.io/cli) page.

## Strapi catalog migration

The public book catalog (`/books`) and category menu now use the Strapi 5 API through `CatalogService`. Links use `documentId`, with filtering, sorting, search, and pagination on the server. Existing numeric `btid` category links resolve through the current Strapi record id. The book detail page also accepts `documentId` for reading details/reviews.

Start the backend in `../reviews-book-backend` with `npm run dev` (port 1337), then run `npm start` here (port 4200). Development uses `proxy.conf.json` to forward `/api` and `/uploads` to Strapi. Restart the frontend dev server after changing this configuration.

For a phone on the same network, run `npm start -- --host 0.0.0.0` and open `http://<computer-LAN-IP>:4200`. The API proxy keeps requests on the same origin, so the phone does not request its own localhost.

Both environment files use `/api`. A production web server must forward `/api` and `/uploads` to Strapi, or the environment must use the deployed API URL with matching backend CORS configuration.

Legacy cover URLs from thitikorn-nupan.com are served from the existing `/assets/books/` files; Strapi cover media takes priority. Missing covers use a local placeholder.

The catalog, book details, reviews, review history, authentication, registration and book administration now use Strapi. Role menus appear directly after the catalog link on the menubar. Profile editing is planned separately.

## Review statistics (admin)

`/review-statistics` shows KPI cards and charts for the last 30 days, this year or all time. The backend calculates every number (`GET /api/reviews/statistics`). `statistics-panels.ts` turns them into chart options and tables without touching the DOM, `chart.component.ts` is the only file that uses the ECharts runtime, and the page component handles loading and filters. ECharts loads only with this route.

## Display themes

The navigation's moon/sun button switches between the default green light theme and a gray dark theme. The choice is stored under `review-books-theme` in localStorage. Without a saved choice, light mode is used regardless of the operating system setting. Theme initialization in `src/index.html` applies the saved choice before the app renders; `ThemeService` handles switching, and `src/theme.css` contains the shared palette. Current coverage is the catalog, book details/reviews, navigation, footer, dropdowns, and loading/error states.


## Book details and reviews

`/books/review?documentId=...` now loads book details and paginated reviews from Strapi. It supports sorting, responsive layouts, both display themes, loading/retry/not-found states, and review submission through `POST /api/reviews`. Numeric `bid` links resolve by the current Strapi record id, not the private imported legacy id.

The review form validates a nonblank comment up to 10,000 characters and a rating from 0–5 with at most one decimal place. It shares the verified authentication state, preserves drafts after failed submissions, and refreshes the review list and average after success. Login/registration links preserve the current book URL, so readers return to the same book after signing in. Public review cards intentionally omit author identities because the backend keeps them private.

The detail route loads on demand so its template, Thai date locale and review form do not all load with the catalog. Backend `findOne` also returns 404 for missing books instead of trying to read an empty response.

## Authentication

`/login` accepts a username or email and an existing password. `/sign-in` creates a member with a username, email, password and confirmation, then signs in automatically. New usernames use 3–40 letters/numbers, dots, underscores or hyphens. New passwords require at least 8 characters and at most 72 UTF-8 bytes; existing migrated passwords still work when logging in.

`UserRegisterService` uses `/api/auth/local`, `/api/auth/local/register`, `/api/auth/refresh`, `/api/auth/logout` and `/api/users/me?populate=role`. Identity/role come from the authenticated API response rather than the old Spring JWT claims. The access token is stored in `sessionStorage.jwtResponse`; the refresh token stays in an HttpOnly cookie. Startup verifies the stored token or restores a session from that cookie. The interceptor shares concurrent refresh requests and retries a rejected API request once. Logging out revokes the server session and removes only authentication storage, preserving theme preferences.

Access tokens and maximum session duration are configured to 24 hours in the backend's `config/plugins.ts`. The responsive account dropdown (`login-status`) shows identity, role, expiry and logout, supports Escape/outside-click dismissal, and follows the shared light/dark palette. There is no profile editor or password-reset screen in this phase.

Production must serve the app over HTTPS and proxy `/api` to Strapi, preserving `Set-Cookie`. The refresh cookie is Secure in production, SameSite=Lax and scoped to `/api/auth`. This project uses the same-origin API proxy; deployments on separate sites need corresponding cookie and CORS configuration.

Authentication regression checks:

```powershell
$env:CHROME_BIN = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm test -- --watch=false --browsers=ChromeHeadless
npm run build
```

The tests cover login/registration payloads, identity restoration, expired/corrupt sessions, refresh concurrency, stale responses, logout failures, credential scoping and return destinations. Browser checks cover registration, invalid inputs, email login, reload/new-tab restoration, return to the same book, logout and desktop/mobile light/dark layouts.

## Review history and book management

The menubar shows `ประวัติรีวิว` for every signed-in member, including admins. Admins also see `จัดการรีวิว`, `จัดการหนังสือ` and `เพิ่มหนังสือ` directly after the catalog/history links. Route guards protect private/admin pages; the backend independently enforces ownership and administrator permissions. `/users/me` now includes only the current account's role name/type without exposing role permissions or allowing role listing.

- `/history-review` loads the current account's reviews through `/api/reviews/mine`. Members and admins can search, sort, paginate, edit ratings/comments and delete their own reviews.
- `/manage-reviews` is the admin view of every review, including a limited author username. Admins can edit/delete reviews from this page.
- `/manage-books` manages create, edit and delete on one page. The editor opens above the list, preserves the current listing during edits, and refreshes after a successful mutation. The menubar's create button opens this same editor. `/add-new-book` redirects to the same workspace in create mode; `/mange-books` and `/mange-history-review` remain aliases.
- Covers are optional. JPEG, PNG, WebP and GIF files up to 5 MB are previewed locally and uploaded after confirmation. An uploaded cover is reused when retrying a failed book save. Editing retains the current cover unless replaced or changed to the default image; existing media files are not deleted when a book is edited.
- Prices accept 0–9,999.99 baht with at most two decimals. Titles are required (255 characters maximum); descriptions are optional (500 characters maximum). Deleting a book also removes all related reviews, which the confirmation dialog explains.

`AlertService` and the global `rb-alert` component provide success/failure feedback with short Web Audio tones, based on the referenced ecommerce-v2 example. Audio unlocks on a user interaction; browser audio failures leave visual alerts working. Sound can be toggled from the account menu or an alert and is remembered under `review-books-sound`. Alerts pause dismissal while hovered/focused.

`ConfirmService` and the native modal dialog require confirmation before creating, updating or deleting a review/book. Cancelling does not send the mutation, and failed requests preserve form fields. Dirty forms prompt before closing or leaving; an in-flight save blocks route departure. Search/filter/sort dropdowns and form categories use the same styled listbox, with selected/hover states, keyboard navigation, scrollbars, disabled states and reactive-form integration in both themes.

The Angular tests exercise role menus/guards, cancellation before requests, upload retry behavior, form preservation, inline book editing, deletion with HTTP 204, audio mute/unlock, modal focus/cancellation and styled dropdown form/keyboard behavior. Backend integration tests cover account roles, ownership, admin CRUD, validation, filtered history, uploads, aggregates and book/review cascade deletion. Legacy Spring service/component files that are no longer routed are retained for reference.

## Persistent visitor statistics

`rb-visitor-stats` sits above the menubar and stays at the top while scrolling on every route, including login and admin pages. The responsive light/dark strip displays cumulative browser visitors and today's visitors; its expandable panel shows pageviews, sessions, the 1,000 starting balance and Thai update time. Unavailable totals use a dash or retain the last loaded value, with no blocking alert or sound.

`AnalyticsService` starts once from the root statistics component. It handles successful `NavigationEnd` events after redirects. Search, sort, pagination, fragments and other query parameters do not create additional pageviews in the same page. Book detail URLs are reduced to `/books/review/<documentId>` so individual books remain distinct without storing the whole query. Reloading or revisiting a different page counts again.

Visitor UUIDs use `review-books-visitor-v1` in localStorage. A shared localStorage record (`review-books-visit-session-v1`) tracks a session with a 30-minute inactivity timeout across tabs, using Web Locks when available. Pointer/keyboard/scroll activity extends an active session; resuming after expiry records a fresh visit, including on the same page. Browser storage failures fall back to memory, so uniqueness becomes less persistent. Different devices/profiles or cleared storage can represent the same person more than once.

All browser access is guarded by `isPlatformBrowser`. Collect/public calls use browser fetch with `credentials: 'omit'` and do not pass through the JWT interceptor. Collection uses keepalive, a timeout and one bounded retry with the same event id. Totals refresh every 30 seconds while visible and after successful collection. Timers/listeners are cleaned up when destroyed. The feature does not delay navigation or show mutation alerts.

Counts come entirely from Strapi, including the persisted starting balance. When moving to a server, restore both backend analytics tables and their indexes with the rest of the database; no frontend number needs changing. A new deployment domain will have a new browser-storage namespace, so returning browsers may be counted as new visitors on that domain.
