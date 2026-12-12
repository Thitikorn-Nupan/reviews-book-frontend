import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
import { UserRegisterService } from './user-register.service';
import { environment } from '../../environments/environment';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private readonly auth: UserRegisterService) {}
  intercept(
    request: HttpRequest<unknown>,
    next: HttpHandler,
  ): Observable<HttpEvent<unknown>> {
    const base = environment.baseUrl.replace(/\/$/, '');
    if (
      !request.url.startsWith(`${base}/`) ||
      request.url.startsWith(`${base}/auth/`) ||
      !this.auth.token
    ) {
      return next.handle(request);
    }
    const authorized = (token: string) =>
      request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
    return next.handle(authorized(this.auth.token)).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status !== 401) return throwError(() => error);
        return this.auth
          .refresh()
          .pipe(switchMap((token) => next.handle(authorized(token))));
      }),
    );
  }
}
