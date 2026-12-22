import { CommonModule, DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterModule } from '@angular/router';
import { EMPTY, Subject, catchError, startWith, switchMap, tap } from 'rxjs';
import { apiErrorMessage } from '../../services/api-feedback';
import {
  ReviewStatistics,
  ReviewStatisticsService,
  StatisticsRange,
} from '../../services/review-statistics.service';
import { ThemeService } from '../../services/theme.service';
import { StyledSelectComponent } from '../styled-select/styled-select.component';
import { ChartComponent } from './chart.component';
import { chartTheme } from './chart-theme';
import { ScrollFocusDirective } from './scroll-focus.directive';
import {
  StatisticsPanel,
  reviewYears,
  statisticsPanels,
} from './statistics-panels';
import { thaiDate, thaiMonth } from './thai-date';

@Component({
  selector: 'app-review-statistics',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    StyledSelectComponent,
    ChartComponent,
    ScrollFocusDirective,
  ],
  templateUrl: './review-statistics.component.html',
  styleUrls: ['../workspace-page.css', './review-statistics.component.css'],
})
export class ReviewStatisticsComponent {
  private readonly service = inject(ReviewStatisticsService);
  private readonly theme = inject(ThemeService);
  private readonly body = inject(DOCUMENT).body;
  private readonly load$ = new Subject<void>();

  protected readonly ranges: { value: StatisticsRange; label: string }[] = [
    { value: '30d', label: '30 วันล่าสุด' },
    { value: 'year', label: 'ปีนี้' },
    { value: 'all', label: 'ทั้งหมด' },
  ];
  protected readonly range = signal<StatisticsRange>('all');
  protected readonly data = signal<ReviewStatistics | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  private readonly chosenYear = signal('');

  protected readonly years = computed(() => {
    const data = this.data();
    return data ? reviewYears(data) : [];
  });
  protected readonly year = computed(() =>
    this.years().includes(this.chosenYear())
      ? this.chosenYear()
      : (this.years()[0] ?? ''),
  );
  protected readonly yearOptions = computed(() =>
    this.years().map((year) => ({ value: year, label: `ปี ${year}` })),
  );
  protected readonly panels = computed<StatisticsPanel[]>(() => {
    const data = this.data();
    // Read here so switching the display theme redraws the charts.
    const dark = this.theme.dark();
    return data?.summary.totalReviews
      ? statisticsPanels(data, chartTheme(dark, this.body), this.year())
      : [];
  });
  protected readonly thaiDate = thaiDate;
  protected readonly thaiMonth = thaiMonth;

  constructor() {
    this.load$
      .pipe(
        startWith(undefined),
        tap(() => {
          this.loading.set(true);
          this.error.set('');
        }),
        // A newer filter cancels the previous request.
        switchMap(() =>
          this.service.get(this.range()).pipe(
            catchError((error: unknown) => {
              this.data.set(null);
              this.error.set(
                error instanceof HttpErrorResponse &&
                  [401, 403].includes(error.status)
                  ? apiErrorMessage(error)
                  : 'เชื่อมต่อระบบไม่สำเร็จ กรุณาลองอีกครั้ง',
              );
              this.loading.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((data) => {
        this.data.set(data);
        this.loading.set(false);
      });
  }

  protected select(range: StatisticsRange): void {
    if (range === this.range()) return;
    this.range.set(range);
    this.load$.next();
  }
  protected retry(): void {
    this.load$.next();
  }
  protected chooseYear(year: string): void {
    this.chosenYear.set(year);
  }
  protected trackPanel(_index: number, panel: StatisticsPanel): string {
    return panel.id;
  }
}
