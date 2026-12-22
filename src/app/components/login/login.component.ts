import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UserRegisterService } from '../../services/user-register.service';
import { identifierFormat, noThai, notBlank } from '../../forms/input-rules';

export function safeReturnUrl(value: string | null): string {
  return value &&
    /^\/(?:books(?:\/review)?|history-review|manage-reviews|manage-books(?:\/[a-z0-9]+\/edit)?|add-new-book|review-statistics)(?:[?#]|$)/i.test(value) &&
    !value.includes('\\')
    ? value
    : '/books';
}

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['../auth-page.css'],
})
export class LoginComponent implements OnInit {
  protected readonly auth = inject(UserRegisterService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly returnUrl = safeReturnUrl(
    this.route.snapshot.queryParamMap.get('returnUrl'),
  );
  protected readonly form = new FormGroup({
    identifier: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        notBlank,
        identifierFormat,
      ],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, notBlank, noThai],
    }),
  });
  protected submitting = false;
  protected showPassword = false;
  protected error = '';

  ngOnInit(): void {
    if (this.auth.user())
      void this.router.navigateByUrl(this.returnUrl, { replaceUrl: true });
  }

  protected login(): void {
    if (this.submitting) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.error = '';
    this.submitting = true;
    const { identifier, password } = this.form.getRawValue();
    this.auth
      .login(identifier, password)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.submitting = false)),
      )
      .subscribe({
        next: () => {
          this.form.reset();
          void this.router.navigateByUrl(this.returnUrl, { replaceUrl: true });
        },
        error: (error) => (this.error = this.auth.errorMessage(error)),
      });
  }
}
