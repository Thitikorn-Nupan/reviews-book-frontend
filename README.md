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

This first phase covers the catalog and navigation. Authentication, registration, review history, book administration, and uploads still use the original Spring API services and need migration in subsequent phases. Their menu links are retained; a complete account/review workflow is not part of this migration yet.

## Display themes

The navigation's moon/sun button switches between the default green light theme and a gray dark theme. The choice is stored under `review-books-theme` in localStorage. Without a saved choice, light mode is used regardless of the operating system setting. Theme initialization in `src/index.html` applies the saved choice before the app renders; `ThemeService` handles switching, and `src/theme.css` contains the shared palette. Current coverage is the catalog, book details/reviews, navigation, footer, dropdowns, and loading/error states.


## Book details and reviews

`/books/review?documentId=...` now loads book details and paginated reviews from Strapi. It supports sorting, responsive layouts, both display themes, loading/retry/not-found states, and review submission through `POST /api/reviews`. Numeric `bid` links resolve by the current Strapi record id, not the private imported legacy id.

The review form validates a nonblank comment up to 10,000 characters and a rating from 0–5 with at most one decimal place. It verifies membership through `/api/users/me`, preserves drafts after failed submissions, and refreshes the review list and average after success. Posting requires a valid Strapi token in the existing `jwtResponse` session (`token` or `jwt`). The login/registration pages still use the original Spring services; migrating those is needed for the complete sign-in-to-review flow. Public review cards intentionally omit author identities because the backend keeps them private.

The detail route loads on demand so its template, Thai date locale and review form do not all load with the catalog. Backend `findOne` also returns 404 for missing books instead of trying to read an empty response.
