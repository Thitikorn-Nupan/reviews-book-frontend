import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import {ProductsByCategoryComponent} from "./components/products-by-category/products-by-category.component";
import {LoginComponent} from "./components/login/login.component";
import {ManageHistoryReviewComponent} from "./components/manage-history-review/manage-history-review.component";
import {HistoryReviewComponent} from "./components/history-review/history-review.component";
import {SignInComponent} from "./components/sign-in/sign-in.component";
import {AddBookComponent} from "./components/add-book/add-book.component";
import {ManageBooksComponent} from "./components/manage-books/manage-books.component";

const routes: Routes = [
  {path: 'books', component: ProductsByCategoryComponent}, // ** query params
  {path: 'add-new-book', component: AddBookComponent},
  {path: 'login', component: LoginComponent},
  {path: 'sign-in', component: SignInComponent},
  {path: 'mange-history-review', component: ManageHistoryReviewComponent},
  {path: 'mange-books', component: ManageBooksComponent},
  {path: 'history-review', component: HistoryReviewComponent},
  {path: 'books/review', loadChildren: () => import('./components/review/review.module').then(module => module.ReviewModule)},
  {path: '',redirectTo:'/books',pathMatch:'full'},
];

@NgModule({
  imports: [RouterModule.forRoot(routes )], //{useHash:true} use hash #
  exports: [RouterModule]
})
export class AppRoutingModule {

}
