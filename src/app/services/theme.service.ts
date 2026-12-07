import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly mode = signal(
    this.document.documentElement.dataset['theme'] === 'dark',
  );
  readonly dark = this.mode.asReadonly();

  toggle(): void {
    const dark = !this.dark();
    this.mode.set(dark);
    this.document.documentElement.dataset['theme'] = dark ? 'dark' : 'light';
    this.document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#1b1d21' : '#31553e');
    try {
      localStorage.setItem('review-books-theme', dark ? 'dark' : 'light');
    } catch {
      /* Switching still works when browser storage is unavailable. */
    }
  }
}
