import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UserRegisterService } from '../../services/user-register.service';
import { emailFormat, noThai, notBlank } from '../../forms/input-rules';
import { safeReturnUrl } from '../login/login.component';

@Component({
  selector: 'app-sign-in',
  templateUrl: './sign-in.component.html',
  styleUrls: ['../auth-page.css'],
})
export class SignInComponent implements OnInit {
  protected readonly auth = inject(UserRegisterService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly returnUrl = safeReturnUrl(
    this.route.snapshot.queryParamMap.get('returnUrl'),
  );
  protected readonly form = new FormGroup(
    {
      username: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(/^[\p{L}\p{N}_.-]{3,40}$/u),
        ],
      }),
      email: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.maxLength(254),
          emailFormat,
        ],
      }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          notBlank,
          noThai,
          Validators.minLength(8),
          (control) =>
            new TextEncoder().encode(control.value).length <= 72
              ? null
              : { bytes: true },
        ],
      }),
      confirmation: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    {
      validators: (group) =>
        group.get('password')?.value === group.get('confirmation')?.value
          ? null
          : { mismatch: true },
    },
  );
  protected submitting = false;
  protected showPassword = false;
  protected error = '';
  protected registered = false;

  ngOnInit(): void {
    if (this.auth.user())
      void this.router.navigateByUrl(this.returnUrl, { replaceUrl: true });
  }

  protected get hasMarks(): boolean {
    return /\p{M}/u.test(this.form.controls.username.value);
  }

  protected invalid(
    name: 'username' | 'email' | 'password' | 'confirmation',
  ): boolean {
    const control = this.form.controls[name];
    return (
      control.touched &&
      (control.invalid ||
        (name === 'confirmation' && this.form.hasError('mismatch')))
    );
  }

  protected signInThenLogin(): void {
    if (this.submitting) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.submitting = true;
    this.error = '';
    const { username, email, password } = this.form.getRawValue();
    this.auth
      .register(username, email, password)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.submitting = false)),
      )
      .subscribe({
        next: (user) => {
          this.form.reset();
          if (user)
            void this.router.navigateByUrl(this.returnUrl, {
              replaceUrl: true,
            });
          else this.registered = true;
        },
        error: (error) => (this.error = this.auth.errorMessage(error, true)),
      });
  }
}
