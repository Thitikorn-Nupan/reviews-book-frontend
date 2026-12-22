import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  Injectable,
  NgZone,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { environment } from '../../environments/environment';

export interface AnalyticsCounts {
  totalPageviews: number;
  uniqueVisitors: number;
  totalSessions: number;
}
export interface AnalyticsSummary extends AnalyticsCounts {
  today: AnalyticsCounts;
  baseline: AnalyticsCounts;
  updatedAt: string;
  timeZone: string;
}
interface VisitorSession {
  id: string;
  lastActivity: number;
}
interface VisitEvent {
  eventId: string;
  event: 'pageview';
  path: string;
  visitorId: string;
  sessionId: string;
}
const VISITOR_KEY = 'review-books-visitor-v1';
const SESSION_KEY = 'review-books-visit-session-v1';
const IDLE = 30 * 60 * 1000;
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly platform = inject(PLATFORM_ID);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  readonly summary = signal<AnalyticsSummary | null>(null);
  readonly unavailable = signal(false);
  private started = false;
  private destroyed = false;
  private lastPath = '';
  private lastTouch = 0;
  private fallbackVisitor = '';
  private fallbackSession?: VisitorSession;
  private refreshing = false;
  private refreshAgain = false;
  private readonly cleanups: (() => void)[] = [];
  private readonly retries = new Set<number>();

  start(): void {
    if (
      this.started ||
      !isPlatformBrowser(this.platform) ||
      !this.document.defaultView
    )
      return;
    this.started = true;
    const win = this.document.defaultView;
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.cleanups.forEach((cleanup) => cleanup());
      this.retries.forEach((timer) => win.clearTimeout(timer));
    });
    // Start once at the root. Only completed navigations contribute pageviews.
    this.router.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => {
        if (event instanceof NavigationEnd) this.track(event.urlAfterRedirects);
      });
    if (this.router.navigated) this.track(this.router.url);
    void this.refresh();
    this.zone.runOutsideAngular(() => {
      const timer = win.setInterval(() => {
        if (!this.document.hidden) void this.refresh();
      }, 30000);
      const activity = () => {
        if (this.document.hidden || Date.now() - this.lastTouch < 15000) return;
        this.lastTouch = Date.now();
        const previous = this.readSession();
        if (previous && Date.now() - previous.lastActivity >= IDLE)
          this.track(this.router.url, true);
        else if (previous)
          this.saveSession({ ...previous, lastActivity: Date.now() });
      };
      const visible = () => {
        if (!this.document.hidden) {
          activity();
          void this.refresh();
        }
      };
      this.document.addEventListener('pointerdown', activity, {
        passive: true,
      });
      this.document.addEventListener('keydown', activity);
      this.document.addEventListener('scroll', activity, {
        passive: true,
        capture: true,
      });
      this.document.addEventListener('visibilitychange', visible);
      this.cleanups.push(() => {
        win.clearInterval(timer);
        this.document.removeEventListener('pointerdown', activity);
        this.document.removeEventListener('keydown', activity);
        this.document.removeEventListener('scroll', activity, true);
        this.document.removeEventListener('visibilitychange', visible);
      });
    });
  }

  private page(url: string): string | null {
    try {
      const tree = this.router.parseUrl(url);
      const path =
        '/' +
        (tree.root.children['primary']?.segments
          .map((segment) => segment.path)
          .join('/') || '');
      if (path === '/books/review') {
        const id = tree.queryParams['documentId'];
        return typeof id === 'string' && /^[a-z0-9]{1,32}$/.test(id)
          ? path + '/' + id
          : path;
      }
      return /^\/(books|login|sign-in|history-review|manage-reviews|manage-books|review-statistics)$/.test(
        path,
      )
        ? path
        : null;
    } catch {
      return null;
    }
  }

  private track(url: string, afterIdle = false): void {
    const path = this.page(url);
    if (!path || (path === this.lastPath && !afterIdle)) return;
    this.lastPath = path;
    void this.withSessionLock(() => {
      const win = this.document.defaultView!;
      const now = Date.now();
      const oldSession = this.readSession();
      // Another tab can already have resumed this session.
      if (afterIdle && oldSession && now - oldSession.lastActivity < IDLE)
        return;
      let visitorId = this.fallbackVisitor;
      try {
        visitorId = win.localStorage.getItem(VISITOR_KEY) || visitorId;
      } catch {}
      if (!UUID.test(visitorId)) visitorId = this.newId();
      if (!visitorId) return;
      this.fallbackVisitor = visitorId;
      try {
        win.localStorage.setItem(VISITOR_KEY, visitorId);
      } catch {}
      const session =
        oldSession &&
        now >= oldSession.lastActivity &&
        now - oldSession.lastActivity < IDLE
          ? { ...oldSession, lastActivity: now }
          : { id: this.newId(), lastActivity: now };
      if (!session.id) return;
      this.saveSession(session);
      const eventId = this.newId();
      if (eventId)
        void this.send({
          eventId,
          event: 'pageview',
          path,
          visitorId,
          sessionId: session.id,
        });
    }).catch(() => {});
  }

  private async withSessionLock(action: () => void): Promise<void> {
    const locks = this.document.defaultView?.navigator.locks;
    if (locks) {
      try {
        await locks.request('review-books-analytics', action);
        return;
      } catch {}
    }
    action();
  }
  private newId(): string {
    const crypto = this.document.defaultView?.crypto;
    if (!crypto?.getRandomValues) return '';
    // getRandomValues also works on a phone visiting an HTTP LAN development URL.
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  private readSession(): VisitorSession | undefined {
    try {
      const saved =
        this.document.defaultView!.localStorage.getItem(SESSION_KEY);
      const session = saved ? JSON.parse(saved) : this.fallbackSession;
      if (
        session &&
        UUID.test(session.id) &&
        typeof session.lastActivity === 'number' &&
        Number.isFinite(session.lastActivity)
      )
        return session;
    } catch {
      return this.fallbackSession;
    }
    return undefined;
  }
  private saveSession(session: VisitorSession): void {
    this.fallbackSession = session;
    try {
      this.document.defaultView!.localStorage.setItem(
        SESSION_KEY,
        JSON.stringify(session),
      );
    } catch {}
  }
  private async send(event: VisitEvent, attempt = 0): Promise<void> {
    if (this.destroyed) return;
    const win = this.document.defaultView!;
    const controller = new AbortController();
    const timeout = win.setTimeout(() => controller.abort(), 8000);
    try {
      const response = await win.fetch(
        environment.baseUrl + '/analytics/collect',
        {
          method: 'POST',
          credentials: 'omit',
          keepalive: true,
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(event),
        },
      );
      if (response.ok) {
        await this.refresh(true);
        return;
      }
      if (response.status < 500) return;
    } catch {
    } finally {
      win.clearTimeout(timeout);
    }
    // One bounded retry, with the exact same event id for server-side deduplication.
    if (!attempt && !this.destroyed) {
      const timer = win.setTimeout(() => {
        this.retries.delete(timer);
        void this.send(event, 1);
      }, 1000);
      this.retries.add(timer);
    }
  }
  async refresh(afterCollect = false): Promise<void> {
    if (!this.started || this.destroyed) return;
    if (this.refreshing) {
      this.refreshAgain ||= afterCollect;
      return;
    }
    this.refreshing = true;
    const win = this.document.defaultView!;
    const controller = new AbortController();
    const timer = win.setTimeout(() => controller.abort(), 8000);
    try {
      const response = await win.fetch(
        environment.baseUrl + '/analytics/public',
        { credentials: 'omit', cache: 'no-store', signal: controller.signal },
      );
      if (!response.ok) throw new Error('Stats unavailable');
      const { data } = await response.json();
      const valid = (value: any) =>
        value &&
        ['uniqueVisitors', 'totalPageviews', 'totalSessions'].every(
          (key) => Number.isSafeInteger(value[key]) && value[key] >= 0,
        );
      if (
        !valid(data) ||
        !valid(data.today) ||
        !valid(data.baseline) ||
        typeof data.updatedAt !== 'string' ||
        !Number.isFinite(Date.parse(data.updatedAt))
      )
        throw new Error('Invalid stats');
      if (!this.destroyed)
        this.zone.run(() => {
          this.summary.set(data);
          this.unavailable.set(false);
        });
    } catch {
      if (!this.destroyed) this.zone.run(() => this.unavailable.set(true));
    } finally {
      win.clearTimeout(timer);
      this.refreshing = false;
      if (this.refreshAgain) {
        this.refreshAgain = false;
        void this.refresh();
      }
    }
  }
}
