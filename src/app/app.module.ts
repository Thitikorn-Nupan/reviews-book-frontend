import { NgModule, isDevMode } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { MenubarComponent } from './components/menubar/menubar.component';
import { MenubarCategoriesComponent } from './components/menubar/menubar-categories/menubar-categories.component';
import { MenubarStatusRegisterComponent } from './components/menubar/menubar-status-register/menubar-status-register.component';
import {HttpClientModule} from "@angular/common/http";
import { ProductsByCategoryComponent } from './components/products-by-category/products-by-category.component';
import {NgOptimizedImage} from "@angular/common";
import { FooterComponent } from './components/footer/footer.component';
import { LoginComponent } from './components/login/login.component';
import {FormsModule, ReactiveFormsModule} from "@angular/forms";
import { ManageHistoryReviewComponent } from './components/manage-history-review/manage-history-review.component';
import { HistoryReviewComponent } from './components/history-review/history-review.component';
import { LoginStatusComponent } from './components/login-status/login-status.component';
import { SignInComponent } from './components/sign-in/sign-in.component';
import { AddBookComponent } from './components/add-book/add-book.component';
import { ServiceWorkerModule } from '@angular/service-worker';
import { PopupComponent } from './components/pop-up/popup.component';
import { ManageBooksComponent } from './components/manage-books/manage-books.component';
import { BookLoadingComponent } from './components/book-loading/book-loading.component';
import { StyledSelectComponent } from './components/styled-select/styled-select.component';

@NgModule({
  declarations: [
    AppComponent,
    MenubarComponent,
    MenubarCategoriesComponent,
    MenubarStatusRegisterComponent,
    ProductsByCategoryComponent,
    FooterComponent,
    LoginComponent,
    ManageHistoryReviewComponent,
    HistoryReviewComponent,
    LoginStatusComponent,
    SignInComponent,
    AddBookComponent,
    PopupComponent,
    ManageBooksComponent
  ],
    imports: [
        BrowserModule,
        StyledSelectComponent,
        BookLoadingComponent,
        AppRoutingModule,
        HttpClientModule,
        NgOptimizedImage,
        FormsModule,
        ServiceWorkerModule.register('ngsw-worker.js', {
            enabled: !isDevMode(),
            // Register the ServiceWorker as soon as the application is stable
            // or after 30 seconds (whichever comes first).
            registrationStrategy: 'registerWhenStable:30000'
        }),
        ReactiveFormsModule,
    ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
