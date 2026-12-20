import { Component, DestroyRef, HostListener, ElementRef, ViewChild, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { ThemeService } from '../../services/theme.service';
import { UserRegisterService } from '../../services/user-register.service';
import { BookWorkspaceService } from '../../services/book-workspace.service';

@Component({
  selector: 'rb-menubar',
  templateUrl: './menubar.component.html',
  styleUrl: './menubar.component.css',
})
export class MenubarComponent {
  protected readonly theme = inject(ThemeService);
  protected readonly auth = inject(UserRegisterService);
  private readonly workspace = inject(BookWorkspaceService);
  @ViewChild('menuToggle') private menuToggle?: ElementRef<HTMLButtonElement>;
  protected enableDropdown = false;
  protected toggleMenu(): void { this.enableDropdown = !this.enableDropdown; }
  @HostListener('window:resize')
  protected onResize(): void {
    if (window.innerWidth > 960) this.enableDropdown = false;
  }
  constructor(private readonly router: Router) {
    router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => (this.enableDropdown = false));
  }
  protected createBook(): void {
    this.enableDropdown = false;
    if (/^\/manage-books(?:[?#]|$)/.test(this.router.url))
      this.workspace.create();
    else
      void this.router.navigate(['/manage-books']).then((opened) => {
        if (opened) this.workspace.create();
      });
  }
  @HostListener('document:keydown.escape') closeMenu(): void {
    if (this.enableDropdown) {
      this.enableDropdown = false;
      this.menuToggle?.nativeElement.focus();
    }
  }
}
