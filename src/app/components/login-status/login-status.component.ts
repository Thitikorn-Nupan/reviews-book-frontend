import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  ViewChild,
  computed,
  inject,
} from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { UserRegisterService } from '../../services/user-register.service';
import { WebStorageService } from '../../services/web-storage.service';
import { AlertService } from '../../services/alert.service';

@Component({
  selector: 'rb-login-status',
  templateUrl: './login-status.component.html',
  styleUrl: './login-status.component.css',
})
export class LoginStatusComponent {
  protected readonly auth = inject(UserRegisterService);
  protected readonly alerts = inject(AlertService);
  private readonly router = inject(Router);
  private readonly element = inject(ElementRef<HTMLElement>);
  private readonly storage = inject(WebStorageService);
  private readonly destroyRef = inject(DestroyRef);
  @ViewChild('accountToggle') private toggle?: ElementRef<HTMLButtonElement>;
  protected open = false;
  protected readonly initial = computed(() =>
    Array.from(this.auth.user()?.username || '?')[0].toUpperCase(),
  );
  protected get expiry(): number {
    return (this.storage.getTokenExpiry() ?? 0) * 1000;
  }

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => (this.open = false));
  }
  @HostListener('document:click', ['$event'])
  outside(event: MouseEvent): void {
    if (!this.element.nativeElement.contains(event.target as Node))
      this.open = false;
  }
  @HostListener('document:keydown.escape')
  escape(): void {
    if (this.open) {
      this.open = false;
      this.toggle?.nativeElement.focus();
    }
  }
  @HostListener('focusout', ['$event'])
  focusOut(event: FocusEvent): void {
    if (!this.element.nativeElement.contains(event.relatedTarget as Node))
      this.open = false;
  }
  protected logout(): void {
    if (this.auth.loggingOut()) return;
    this.auth
      .logout()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((success) => {
        if (success) {
          this.open = false;
          void this.router.navigate(['/books']);
        }
      });
  }
}
