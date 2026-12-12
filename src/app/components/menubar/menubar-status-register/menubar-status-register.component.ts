import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UserRegisterService } from '../../../services/user-register.service';
import { safeReturnUrl } from '../../login/login.component';

@Component({
  selector: 'menubar-status-register',
  templateUrl: './menubar-status-register.component.html',
  styleUrl: './menubar-status-register.component.css',
})
export class MenubarStatusRegisterComponent {
  protected readonly auth = inject(UserRegisterService);
  private readonly router = inject(Router);
  protected get returnUrl(): string {
    const tree = this.router.parseUrl(this.router.url);
    return safeReturnUrl(tree.queryParams['returnUrl'] || this.router.url);
  }
}
