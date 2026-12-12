import { TestBed } from '@angular/core/testing';
import { HTTP_INTERCEPTORS, HttpClient } from '@angular/common/http';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { UserRegisterService } from './user-register.service';
import { WebStorageService } from './web-storage.service';
import { AuthInterceptor } from './auth.interceptor';
import { safeReturnUrl } from '../components/login/login.component';

describe('Strapi authentication', () => {
  let auth: UserRegisterService;
  let http: HttpTestingController;
  let client: HttpClient;
  const user = {
    id: 42,
    username: 'reader',
    email: 'reader@example.test',
    role: { type: 'authenticated', name: 'User' },
  };
  const token = (exp = Math.floor(Date.now() / 1000) + 86400) =>
    btoa('{}') + '.' + btoa(JSON.stringify({ id: 42, exp })) + '.signature';
  const saveSession = (value = token()) =>
    sessionStorage.setItem(
      'jwtResponse',
      JSON.stringify({ token: value, user }),
    );
  const me = () => http.expectOne('/api/users/me?populate=role');

  beforeEach(() => {
    sessionStorage.removeItem('jwtResponse');
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
      ],
    });
    auth = TestBed.inject(UserRegisterService);
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
  });
  afterEach(() => {
    http.verify();
    sessionStorage.removeItem('jwtResponse');
    sessionStorage.removeItem('auth-test-draft');
  });

  it('logs in using a trimmed identifier and loads identity from users/me', () => {
    let result: unknown;
    auth
      .login(' reader@example.test ', 'original-password')
      .subscribe((value) => (result = value));
    const login = http.expectOne('/api/auth/local');
    expect(login.request.body).toEqual({
      identifier: 'reader@example.test',
      password: 'original-password',
    });
    expect(login.request.withCredentials).toBeTrue();
    login.flush({ jwt: token(), user });
    const request = me();
    expect(request.request.headers.get('Authorization')).toBe(
      'Bearer ' + auth.token,
    );
    request.flush(user);
    expect(result).toEqual(user);
    expect(auth.user()).toEqual(user);
    expect(
      JSON.parse(sessionStorage.getItem('jwtResponse')!).user.role.type,
    ).toBe('authenticated');
  });

  it('registers with separate username/email and restores the authenticated user', () => {
    auth
      .register(' reader ', ' READER@EXAMPLE.TEST ', 'new-password')
      .subscribe();
    const register = http.expectOne('/api/auth/local/register');
    expect(register.request.body).toEqual({
      username: 'reader',
      email: 'reader@example.test',
      password: 'new-password',
    });
    expect(register.request.withCredentials).toBeTrue();
    register.flush({ jwt: token(), user });
    me().flush(user);
    expect(auth.user()).toEqual(user);
  });

  it('handles email confirmation without treating registration as an active session', () => {
    let result: unknown = 'pending';
    auth
      .register('reader', user.email, 'new-password')
      .subscribe((value) => (result = value));
    http.expectOne('/api/auth/local/register').flush({ user });
    expect(result).toBeNull();
    expect(auth.user()).toBeNull();
    expect(auth.token).toBe('');
  });

  it('restores a valid access token after reloading', () => {
    saveSession();
    auth.restore().subscribe();
    me().flush(user);
    expect(auth.user()).toEqual(user);
    expect(auth.restoring()).toBeFalse();
  });

  it('restores a new tab through its HttpOnly refresh cookie', () => {
    auth.restore().subscribe();
    const refresh = http.expectOne('/api/auth/refresh');
    expect(refresh.request.withCredentials).toBeTrue();
    expect(refresh.request.body).toEqual({});
    refresh.flush({ jwt: token() });
    me().flush(user);
    expect(auth.user()).toEqual(user);
  });

  it('recovers an expired or invalid token before loading identity', () => {
    saveSession(token(1));
    auth.restore().subscribe();
    http.expectOne('/api/auth/refresh').flush({ jwt: token() });
    me().flush(user);
    expect(auth.user()).toEqual(user);
  });

  it('recovers a rejected stored token using the cookie', () => {
    saveSession();
    auth.restore().subscribe();
    me().flush({}, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/auth/refresh').flush({ jwt: token() });
    me().flush(user);
    expect(auth.user()).toEqual(user);
  });

  it('shares one refresh request across simultaneous failed API requests', () => {
    saveSession();
    client.get('/api/reviews/mine').subscribe();
    client.get('/api/books').subscribe();
    http
      .expectOne('/api/reviews/mine')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    http
      .expectOne('/api/books')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    const fresh = token();
    http.expectOne('/api/auth/refresh').flush({ jwt: fresh });
    const mine = http.expectOne('/api/reviews/mine');
    const books = http.expectOne('/api/books');
    expect(mine.request.headers.get('Authorization')).toBe('Bearer ' + fresh);
    expect(books.request.headers.get('Authorization')).toBe('Bearer ' + fresh);
    mine.flush({});
    books.flush({});
  });

  it('does not retry or sign out on a permission error', () => {
    saveSession();
    auth.user.set(user);
    client.post('/api/books', {}).subscribe({ error: () => {} });
    http
      .expectOne('/api/books')
      .flush({}, { status: 403, statusText: 'Forbidden' });
    expect(auth.user()).toEqual(user);
    http.expectNone('/api/auth/refresh');
  });

  it('does not let an older refresh overwrite a new login', () => {
    auth.refresh().subscribe({ error: () => {} });
    const staleRefresh = http.expectOne('/api/auth/refresh');
    auth.login('reader', 'new-password').subscribe();
    const freshToken = token();
    http.expectOne('/api/auth/local').flush({ jwt: freshToken, user });
    me().flush(user);
    staleRefresh.flush({ jwt: 'obsolete-token' });
    expect(auth.token).toBe(freshToken);
    expect(auth.user()).toEqual(user);
  });

  it('never attaches credentials to outside URLs', () => {
    saveSession();
    client.get('https://example.test/api/books').subscribe();
    const request = http.expectOne('https://example.test/api/books');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush({});
  });

  it('clears rejected sessions without clearing unrelated storage', () => {
    saveSession(token(1));
    sessionStorage.setItem('auth-test-draft', 'keep me');
    auth.user.set(user);
    auth.restore().subscribe();
    http
      .expectOne('/api/auth/refresh')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.token).toBe('');
    expect(auth.user()).toBeNull();
    expect(sessionStorage.getItem('auth-test-draft')).toBe('keep me');
  });

  it('revokes the cookie-backed server session before clearing local identity', () => {
    saveSession();
    auth.user.set(user);
    sessionStorage.setItem('auth-test-draft', 'keep me');
    let success = false;
    auth.logout().subscribe((value) => (success = value));
    const logout = http.expectOne('/api/auth/logout');
    expect(logout.request.withCredentials).toBeTrue();
    expect(auth.user()).toEqual(user);
    logout.flush({ ok: true });
    expect(success).toBeTrue();
    expect(auth.user()).toBeNull();
    expect(auth.token).toBe('');
    expect(sessionStorage.getItem('auth-test-draft')).toBe('keep me');
  });

  it('keeps the session available to retry if logout fails offline', () => {
    saveSession();
    auth.user.set(user);
    let success = true;
    auth.logout().subscribe((value) => (success = value));
    http
      .expectOne('/api/auth/logout')
      .error(new ProgressEvent('network error'));
    expect(success).toBeFalse();
    expect(auth.user()).toEqual(user);
    expect(auth.token).not.toBe('');
    expect(auth.loggingOut()).toBeFalse();
    expect(auth.notice()).toContain('ออกจากระบบไม่สำเร็จ');
  });

  it('handles malformed storage without breaking page startup', () => {
    sessionStorage.setItem('jwtResponse', '{invalid json');
    expect(TestBed.inject(WebStorageService).getTokenExpiry()).toBeNull();
    auth.restore().subscribe();
    http
      .expectOne('/api/auth/refresh')
      .flush({}, { status: 400, statusText: 'Bad Request' });
    expect(auth.user()).toBeNull();
    expect(auth.restoring()).toBeFalse();
  });

  it('allows only catalog/book return destinations', () => {
    expect(safeReturnUrl('/books/review?documentId=abc')).toBe(
      '/books/review?documentId=abc',
    );
    expect(safeReturnUrl('/books?category=abc')).toBe('/books?category=abc');
    for (const url of [
      'https://example.test',
      '//example.test',
      '/login',
      '/books/../../login',
    ]) {
      expect(safeReturnUrl(url)).toBe('/books');
    }
  });
});
