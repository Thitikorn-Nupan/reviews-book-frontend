import { PLATFORM_ID } from '@angular/core';
import {
  fakeAsync,
  flushMicrotasks,
  TestBed,
  tick,
} from '@angular/core/testing';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationStart,
  Router,
} from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { AnalyticsService } from './analytics.service';

const visitorKey = 'review-books-visitor-v1';
const sessionKey = 'review-books-visit-session-v1';
const stats = {
  uniqueVisitors: 1000,
  totalPageviews: 1000,
  totalSessions: 1000,
  today: { uniqueVisitors: 0, totalPageviews: 0, totalSessions: 0 },
  baseline: { uniqueVisitors: 1000, totalPageviews: 1000, totalSessions: 1000 },
  updatedAt: '2026-12-12T00:00:00Z',
  timeZone: 'Asia/Bangkok',
};
const response = (status = 200): Response =>
  ({
    ok: true,
    status,
    json: () => Promise.resolve({ data: stats }),
  }) as Response;

describe('Browser analytics', () => {
  let service: AnalyticsService;
  let router: Router;
  let requests: { url: string; init?: RequestInit }[];
  let fetch: jasmine.Spy;
  beforeEach(() => {
    localStorage.removeItem(visitorKey);
    localStorage.removeItem(sessionKey);
    requests = [];
    TestBed.configureTestingModule({ imports: [RouterTestingModule] });
    router = TestBed.inject(Router);
    fetch = spyOn(window, 'fetch').and.callFake((input, init) => {
      const url = String(input);
      requests.push({ url, init });
      return Promise.resolve(response(url.endsWith('/collect') ? 204 : 200));
    });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    localStorage.removeItem(visitorKey);
    localStorage.removeItem(sessionKey);
  });
  const initialize = () => {
    service = TestBed.inject(AnalyticsService);
    // Test the observable routing/storage/network behavior without a native Web Lock task.
    spyOn<any>(service, 'withSessionLock').and.callFake(
      async (action: () => void) => action(),
    );
    service.start();
  };
  const navigate = (id: number, url: string) =>
    (router.events as any).next(new NavigationEnd(id, url, url));
  const posts = () =>
    requests.filter((request) => request.url.endsWith('/collect'));
  const payload = (index: number) =>
    JSON.parse(posts()[index].init!.body as string);
  const finish = () => {
    TestBed.resetTestingModule();
    flushMicrotasks();
  };

  it('counts completed pages once and strips searches, fragments and redirect destinations', fakeAsync(() => {
    initialize();
    service.start();
    (router.events as any).next(new NavigationStart(1, '/manage-books'));
    (router.events as any).next(
      new NavigationCancel(1, '/manage-books', 'guard'),
    );
    expect(posts().length).toBe(0);
    navigate(2, '/login?returnUrl=/manage-books&email=private@example.test');
    navigate(3, '/login#form');
    navigate(4, '/books?search=private&sort=title:asc');
    navigate(5, '/books?sort=price:asc');
    navigate(6, '/books/review?documentId=book123&search=private');
    navigate(7, '/books/review?documentId=book456');
    flushMicrotasks();
    expect(posts().length).toBe(4);
    expect(posts().map((_, index) => payload(index).path)).toEqual([
      '/login',
      '/books',
      '/books/review/book123',
      '/books/review/book456',
    ]);
    expect(JSON.stringify(posts())).not.toContain('private');
    expect(posts()[0].init!.credentials).toBe('omit');
    expect(posts()[0].init!.keepalive).toBeTrue();
    expect((posts()[0].init!.headers as any).Authorization).toBeUndefined();
    expect(service.summary()?.uniqueVisitors).toBe(1000);
    finish();
  }));
  it('preserves a visitor and shares the active session across new service instances', fakeAsync(() => {
    initialize();
    navigate(1, '/books');
    flushMicrotasks();
    const first = payload(0);
    const second = TestBed.runInInjectionContext(() => new AnalyticsService());
    spyOn<any>(second, 'withSessionLock').and.callFake(
      async (action: () => void) => action(),
    );
    second.start();
    navigate(2, '/history-review');
    flushMicrotasks();
    expect(payload(1).visitorId).toBe(first.visitorId);
    expect(payload(1).sessionId).toBe(first.sessionId);
    expect(payload(2).sessionId).toBe(first.sessionId);
    expect(payload(1).eventId).not.toBe(payload(2).eventId);
    finish();
  }));
  it('starts a new session after 30 minutes while keeping the same visitor', fakeAsync(() => {
    initialize();
    navigate(1, '/books');
    flushMicrotasks();
    const first = payload(0);
    localStorage.setItem(
      sessionKey,
      JSON.stringify({
        id: first.sessionId,
        lastActivity: Date.now() - 1800001,
      }),
    );
    navigate(2, '/login');
    flushMicrotasks();
    expect(payload(1).visitorId).toBe(first.visitorId);
    expect(payload(1).sessionId).not.toBe(first.sessionId);
    finish();
  }));
  it('keeps navigation working when browser storage is unavailable', fakeAsync(() => {
    spyOn(Storage.prototype, 'getItem').and.throwError('Storage blocked');
    spyOn(Storage.prototype, 'setItem').and.throwError('Storage blocked');
    initialize();
    navigate(1, '/books');
    navigate(2, '/login');
    flushMicrotasks();
    expect(posts().length).toBe(2);
    expect(payload(0).visitorId).toBe(payload(1).visitorId);
    expect(payload(0).sessionId).toBe(payload(1).sessionId);
    finish();
  }));
  it('retries a failed event once with the same id and preserves loaded totals on summary failure', fakeAsync(() => {
    initialize();
    flushMicrotasks();
    let failed = false;
    fetch.and.callFake((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      requests.push({ url, init });
      if (url.endsWith('/collect')) {
        if (!failed) {
          failed = true;
          return Promise.reject(new Error('Offline'));
        }
        return Promise.resolve(response(204));
      }
      return Promise.reject(new Error('Offline'));
    });
    navigate(1, '/books');
    flushMicrotasks();
    tick(1000);
    flushMicrotasks();
    expect(posts().length).toBe(2);
    expect(payload(0).eventId).toBe(payload(1).eventId);
    expect(service.summary()?.uniqueVisitors).toBe(1000);
    expect(service.unavailable()).toBeTrue();
    tick(2000);
    flushMicrotasks();
    expect(posts().length).toBe(2);
    finish();
  }));
  it('does not access browser storage or send requests during server rendering', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
    });
    const storage = spyOn(Storage.prototype, 'getItem').and.throwError(
      'No DOM',
    );
    TestBed.inject(AnalyticsService).start();
    expect(storage).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
});
