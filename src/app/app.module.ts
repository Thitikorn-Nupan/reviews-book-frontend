import { APP_INITIALIZER, NgModule, isDevMode } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { MenubarComponent } from './components/menubar/menubar.component';
import { MenubarCategoriesComponent } from './components/menubar/menubar-categories/menubar-categories.component';
import { MenubarStatusRegisterComponent } from './components/menubar/menubar-status-register/menubar-status-register.component';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { UserRegisterService } from './services/user-register.service';
import { AuthInterceptor } from './services/auth.interceptor';
import { firstValueFrom } from 'rxjs';
import { ProductsByCategoryComponent } from './components/products-by-category/products-by-category.component';
import { FooterComponent } from './components/footer/footer.component';
import { LoginComponent } from './components/login/login.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { LoginStatusComponent } from './components/login-status/login-status.component';
import { SignInComponent } from './components/sign-in/sign-in.component';
import { ServiceWorkerModule } from '@angular/service-worker';
import { AlertComponent } from './components/alert/alert.component';
import { ConfirmDialogComponent } from './components/confirm-dialog/confirm-dialog.component';
import { BookLoadingComponent } from './components/book-loading/book-loading.component';
import { StyledSelectComponent } from './components/styled-select/styled-select.component';
import { CleanTextDirective } from './forms/clean-text.directive';
import { VisitorStatsComponent } from './components/visitor-stats/visitor-stats.component';

@NgModule({
  declarations: [
    AppComponent,
    MenubarComponent,
    MenubarCategoriesComponent,
    MenubarStatusRegisterComponent,
    ProductsByCategoryComponent,
    FooterComponent,
    LoginComponent,
    LoginStatusComponent,
    SignInComponent,
  ],
  imports: [
    BrowserModule,
    VisitorStatsComponent,
    AlertComponent,
    ConfirmDialogComponent,
    StyledSelectComponent,
    CleanTextDirective,
    BookLoadingComponent,
    AppRoutingModule,
    HttpClientModule,
    FormsModule,
    ServiceWorkerModule.register('ngsw-worker.js', {
      enabled: !isDevMode(),
      // Register the ServiceWorker as soon as the application is stable
      // or after 30 seconds (whichever comes first).
      registrationStrategy: 'registerWhenStable:30000',
    }),
    ReactiveFormsModule,
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    {
      provide: APP_INITIALIZER,
      useFactory: (auth: UserRegisterService) => () =>
        firstValueFrom(auth.restore()),
      deps: [UserRegisterService],
      multi: true,
    },
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
