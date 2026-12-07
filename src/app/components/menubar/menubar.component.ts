import { Component, DestroyRef, HostListener, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'rb-menubar',
  templateUrl: './menubar.component.html',
  styleUrl: './menubar.component.css',
})
export class MenubarComponent {
  protected readonly theme = inject(ThemeService);
  protected enableDropdown = false;
  constructor(router: Router) {
    router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => (this.enableDropdown = false));
  }
  @HostListener('document:keydown.escape') closeMenu(): void {
    this.enableDropdown = false;
  }
}
