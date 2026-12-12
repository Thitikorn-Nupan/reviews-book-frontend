import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import {
  Router,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  UrlTree,
  NavigationStart,
} from '@angular/router';
import { signal } from '@angular/core';
import { AlertService } from './alert.service';
import { ConfirmService } from './confirm.service';
import { accessGuard, unsavedChangesGuard } from './access.guard';
import { UserRegisterService, AuthUser } from './user-register.service';
import { createReviewForm } from './review-form';

describe('Feedback and permissions', () => {
  let alerts: AlertService;
  let confirm: ConfirmService;
  let router: Router;
  const user = signal<AuthUser | null>(null);
  beforeEach(() => {
    localStorage.removeItem('review-books-sound');
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [{ provide: UserRegisterService, useValue: { user } }],
    });
    alerts = TestBed.inject(AlertService);
    confirm = TestBed.inject(ConfirmService);
    router = TestBed.inject(Router);
    user.set(null);
  });
  afterEach(() => localStorage.removeItem('review-books-sound'));
  it('keeps feedback readable while hovered/focused, then dismisses it', fakeAsync(() => {
    alerts.success('บันทึกแล้ว');
    const id = alerts.alerts()[0].id;
    tick(5000);
    alerts.pause(id);
    tick(10000);
    expect(alerts.alerts().length).toBe(1);
    alerts.resume(id);
    tick(6000);
    expect(alerts.alerts().length).toBe(0);
  }));
  it('caps stacked notifications and remembers the sound preference', () => {
    for (let i = 0; i < 5; i++) alerts.success('result-' + i);
    expect(alerts.alerts().length).toBe(3);
    alerts.toggleSound();
    expect(alerts.soundEnabled()).toBeFalse();
    expect(localStorage.getItem('review-books-sound')).toBe('off');
  });
  it('cancels a confirmation when navigating and resolves its answer once', () => {
    const answers: boolean[] = [];
    confirm
      .ask({ title: 'ลบ?', detail: 'test' })
      .subscribe((answer) => answers.push(answer));
    (router.events as any).next(new NavigationStart(1, '/books'));
    confirm.close(true);
    expect(answers).toEqual([false]);
    expect(confirm.current()).toBeNull();
  });
  it('requires a deliberate confirmation for leaving a dirty form', () => {
    let decision: boolean | undefined;
    const result = TestBed.runInInjectionContext(() =>
      unsavedChangesGuard(
        { isSaving: () => false, hasUnsavedChanges: () => true },
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
        {} as RouterStateSnapshot,
      ),
    );
    expect(typeof result).not.toBe('boolean');
    (result as any).subscribe((value: boolean) => (decision = value));
    confirm.close(false);
    expect(decision).toBeFalse();
  });
  it('blocks leaving while an API mutation is pending', () => {
    const result = TestBed.runInInjectionContext(() =>
      unsavedChangesGuard(
        { isSaving: () => true, hasUnsavedChanges: () => true },
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
        {} as RouterStateSnapshot,
      ),
    );
    expect(result).toBeFalse();
    expect(confirm.current()).toBeNull();
  });
  it('routes guests to login with their intended destination', () => {
    const result = TestBed.runInInjectionContext(() =>
      accessGuard(
        { data: {} } as ActivatedRouteSnapshot,
        { url: '/history-review' } as RouterStateSnapshot,
      ),
    );
    expect(router.serializeUrl(result as UrlTree)).toContain(
      '/login?returnUrl=%2Fhistory-review',
    );
  });
  it('allows member history, blocks member book administration, and allows admins', () => {
    user.set({
      id: 1,
      username: 'reader',
      email: 'reader@example.test',
      role: { type: 'authenticated', name: 'User' },
    });
    const guard = (admin: boolean) =>
      TestBed.runInInjectionContext(() =>
        accessGuard(
          { data: { admin } } as unknown as ActivatedRouteSnapshot,
          { url: '/manage-books' } as RouterStateSnapshot,
        ),
      );
    expect(guard(false)).toBeTrue();
    expect(router.serializeUrl(guard(true) as UrlTree)).toBe('/books');
    user.update((value) => ({
      ...value!,
      role: { type: 'admin', name: 'Admin' },
    }));
    expect(guard(true)).toBeTrue();
  });
  it('validates review drafts including whitespace, zero rating and decimal precision', () => {
    const form = createReviewForm();
    form.setValue({ comment: '   ', rating: 3 });
    expect(form.valid).toBeFalse();
    form.setValue({ comment: 'มุมมองของฉัน', rating: 0 });
    expect(form.valid).toBeTrue();
    form.controls.rating.setValue(4.25);
    expect(form.valid).toBeFalse();
    form.controls.rating.setValue(4.2);
    expect(form.valid).toBeTrue();
  });
});
