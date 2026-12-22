import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ProductsByCategoryComponent } from './components/products-by-category/products-by-category.component';
import { LoginComponent } from './components/login/login.component';
import { SignInComponent } from './components/sign-in/sign-in.component';
import { accessGuard, unsavedChangesGuard } from './services/access.guard';
const routes: Routes = [
  { path: 'books', component: ProductsByCategoryComponent },
  { path: 'login', component: LoginComponent },
  { path: 'sign-in', component: SignInComponent },
  {
    path: 'history-review',
    canActivate: [accessGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () =>
      import('./components/history-review/history-review.component').then(
        (m) => m.HistoryReviewComponent,
      ),
  },
  {
    path: 'manage-reviews',
    data: { admin: true, allReviews: true },
    canActivate: [accessGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () =>
      import('./components/history-review/history-review.component').then(
        (m) => m.HistoryReviewComponent,
      ),
  },
  {
    path: 'manage-books',
    data: { admin: true },
    canActivate: [accessGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () =>
      import('./components/manage-books/manage-books.component').then(
        (m) => m.ManageBooksComponent,
      ),
  },
  {
    path: 'review-statistics',
    data: { admin: true },
    canActivate: [accessGuard],
    loadComponent: () =>
      import('./components/review-statistics/review-statistics.component').then(
        (m) => m.ReviewStatisticsComponent,
      ),
  },
  {
    path: 'add-new-book',
    redirectTo: 'manage-books?create=1',
    pathMatch: 'full',
  },
  { path: 'mange-books', redirectTo: 'manage-books', pathMatch: 'full' },
  {
    path: 'mange-history-review',
    redirectTo: 'manage-reviews',
    pathMatch: 'full',
  },
  {
    path: 'books/review',
    loadChildren: () =>
      import('./components/review/review.module').then((m) => m.ReviewModule),
  },
  { path: '', redirectTo: '/books', pathMatch: 'full' },
  { path: '**', redirectTo: '/books' },
];
@NgModule({
  imports: [
    RouterModule.forRoot(routes, { scrollPositionRestoration: 'enabled' }),
  ],
  exports: [RouterModule],
})
export class AppRoutingModule {}
