import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  OnInit,
  inject,
} from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AnalyticsService } from '../../services/analytics.service';

@Component({
  selector: 'rb-visitor-stats',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './visitor-stats.component.html',
  styleUrl: './visitor-stats.component.css',
})
export class VisitorStatsComponent implements OnInit {
  protected readonly analytics = inject(AnalyticsService);
  private readonly element: ElementRef<HTMLElement> = inject(ElementRef);
  protected open = false;
  constructor() {
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event instanceof NavigationStart) this.open = false;
      });
  }
  ngOnInit(): void {
    this.analytics.start();
  }
  @HostListener('document:click', ['$event']) outside(event: MouseEvent): void {
    if (!this.element.nativeElement.contains(event.target as Node))
      this.open = false;
  }
  @HostListener('document:keydown.escape') escape(): void {
    if (this.open) {
      this.open = false;
      this.element.nativeElement
        .querySelector<HTMLButtonElement>('.stats-toggle')
        ?.focus();
    }
  }
  @HostListener('focusout', ['$event']) blur(event: FocusEvent): void {
    if (!this.element.nativeElement.contains(event.relatedTarget as Node))
      this.open = false;
  }
}
