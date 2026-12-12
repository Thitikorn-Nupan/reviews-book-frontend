import { Injectable, signal } from '@angular/core';
import {
  HttpBackend,
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
} from '@angular/common/http';
import {
  Observable,
  catchError,
  finalize,
  map,
  of,
  shareReplay,
  switchMap,
  tap,
  throwError,
  timeout,
} from 'rxjs';
import { environment } from '../../environments/environment';
import { WebStorageService } from './web-storage.service';

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  role?: { type: string; name: string };
}
interface AuthResponse {
  jwt?: string;
  user: AuthUser;
}

@Injectable({ providedIn: 'root' })
export class UserRegisterService {
  private readonly http: HttpClient;
  private readonly base = environment.baseUrl;
  readonly user = signal<AuthUser | null>(null);
  readonly restoring = signal(true);
  readonly loggingOut = signal(false);
  readonly notice = signal('');
  private refreshRequest?: Observable<string>;
  private revision = 0;

  constructor(
    backend: HttpBackend,
    private readonly storage: WebStorageService,
  ) {
    // Auth bypasses the interceptor so refreshing can never recurse.
    this.http = new HttpClient(backend);
  }

  get token(): string {
    return this.storage.getSession('jwtResponse')?.token || '';
  }

  restore(): Observable<AuthUser | null> {
    this.restoring.set(true);
    const request =
      this.token && (this.storage.getTokenExpiry() ?? 0) > Date.now() / 1000
        ? this.loadUser().pipe(
            catchError((error: HttpErrorResponse) =>
              error.status === 401
                ? this.refresh().pipe(switchMap(() => this.loadUser()))
                : throwError(() => error),
            ),
          )
        : this.refresh().pipe(switchMap(() => this.loadUser()));
    return request.pipe(
      timeout(10000),
      catchError((error: HttpErrorResponse) => {
        if ([400, 401, 403].includes(error.status)) this.clearSession();
        else this.notice.set('ตรวจสอบการเข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง');
        return of(null);
      }),
      finalize(() => this.restoring.set(false)),
    );
  }

  login(identifier: string, password: string): Observable<AuthUser> {
    return this.http
      .post<AuthResponse>(
        `${this.base}/auth/local`,
        {
          identifier: identifier.trim(),
          password,
        },
        { withCredentials: true },
      )
      .pipe(
        timeout(15000),
        tap((response) => this.beginSession(response.jwt!)),
        switchMap(() => this.loadUser()),
      );
  }

  register(
    username: string,
    email: string,
    password: string,
  ): Observable<AuthUser | null> {
    return this.http
      .post<AuthResponse>(
        `${this.base}/auth/local/register`,
        {
          username: username.trim(),
          email: email.trim().toLowerCase(),
          password,
        },
        { withCredentials: true },
      )
      .pipe(
        timeout(15000),
        switchMap((response) => {
          if (!response.jwt) return of(null);
          this.beginSession(response.jwt);
          return this.loadUser();
        }),
      );
  }

  loadUser(): Observable<AuthUser> {
    return this.http
      .get<AuthUser>(`${this.base}/users/me`, {
        params: { populate: 'role' },
        headers: this.headers(),
      })
      .pipe(
        timeout(10000),
        tap((user) => {
          this.user.set(user);
          this.notice.set('');
          this.storage.setSession('jwtResponse', { token: this.token, user });
        }),
      );
  }

  refresh(): Observable<string> {
    if (!this.refreshRequest) {
      const revision = this.revision;
      this.refreshRequest = this.http
        .post<{ jwt: string }>(
          `${this.base}/auth/refresh`,
          {},
          {
            withCredentials: true,
          },
        )
        .pipe(
          timeout(10000),
          map((response) => {
            if (revision !== this.revision) throw new Error('Session changed');
            this.saveToken(response.jwt);
            return response.jwt;
          }),
          catchError((error: HttpErrorResponse) => {
            if (
              revision === this.revision &&
              [400, 401, 403].includes(error.status)
            ) {
              const hadSession = !!this.token;
              this.clearSession();
              if (hadSession)
                this.notice.set('เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง');
            }
            return throwError(() => error);
          }),
          finalize(() => {
            this.refreshRequest = undefined;
          }),
          shareReplay({ bufferSize: 1, refCount: false }),
        );
    }
    return this.refreshRequest;
  }

  logout(): Observable<boolean> {
    this.loggingOut.set(true);
    this.notice.set('');
    const access =
      this.refreshRequest ??
      ((this.storage.getTokenExpiry() ?? 0) > Date.now() / 1000
        ? of(this.token)
        : this.refresh());
    return access.pipe(
      switchMap((token) =>
        this.http.post(
          `${this.base}/auth/logout`,
          {},
          {
            headers: new HttpHeaders({ Authorization: `Bearer ${token}` }),
            withCredentials: true,
          },
        ),
      ),
      timeout(15000),
      map(() => {
        this.clearSession();
        return true;
      }),
      catchError((error: HttpErrorResponse) => {
        if ([400, 401].includes(error.status)) {
          this.clearSession();
          return of(true);
        }
        this.notice.set('ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง');
        return of(false);
      }),
      finalize(() => this.loggingOut.set(false)),
    );
  }

  clearSession(): void {
    this.revision++;
    this.user.set(null);
    this.storage.removeSession('jwtResponse');
  }
  private saveToken(token: string): void {
    this.storage.setSession('jwtResponse', { token, user: this.user() });
  }
  private beginSession(token: string): void {
    this.revision++;
    this.user.set(null);
    this.saveToken(token);
  }
  private headers(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.token}` });
  }

  errorMessage(error: HttpErrorResponse, registration = false): string {
    const message = String(error.error?.error?.message || '');
    if (
      !(error instanceof HttpErrorResponse) ||
      error.status === 0 ||
      error.status >= 500
    )
      return 'เชื่อมต่อระบบไม่สำเร็จ กรุณาลองอีกครั้ง';
    if (error.status === 429)
      return 'คุณลองหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่';
    if (/taken|already/i.test(message))
      return 'ชื่อผู้ใช้หรืออีเมลนี้ถูกใช้งานแล้ว';
    if (/blocked/i.test(message))
      return 'บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแล';
    if (/not confirmed/i.test(message))
      return 'กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ';
    if (/disabled/i.test(message))
      return 'ระบบยังไม่เปิดให้สมัครสมาชิก กรุณาลองใหม่ภายหลัง';
    return registration
      ? 'สมัครสมาชิกไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง'
      : 'ชื่อผู้ใช้ อีเมล หรือรหัสผ่านไม่ถูกต้อง';
  }
}
