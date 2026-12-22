import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { ReviewStatistics } from '../../services/review-statistics.service';
import { ThemeService } from '../../services/theme.service';
import { chartTheme } from './chart-theme';
import { ReviewStatisticsComponent } from './review-statistics.component';
import {
  calendarPanel,
  donutSlices,
  reviewYears,
  scaleSteps,
  statisticsPanels,
} from './statistics-panels';
import { thaiDate, thaiMonth } from './thai-date';

const sample: ReviewStatistics = {
  range: 'all',
  from: '2025-12-30',
  to: '2026-01-05',
  updatedAt: '2026-01-05T05:00:00Z',
  summary: {
    totalReviews: 3,
    averageRating: 3.5,
    busiestMonth: { month: '2026-01', count: 2 },
  },
  timeline: {
    unit: 'month',
    points: [
      { period: '2025-12', count: 1, averageRating: 4 },
      { period: '2026-01', count: 2, averageRating: 3.25 },
    ],
  },
  ratings: [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: stars === 4 ? 2 : stars === 3 ? 1 : 0,
  })),
  activity: [
    { weekday: 0, startHour: 9, count: 2 },
    { weekday: 6, startHour: 21, count: 1 },
  ],
  daily: [
    { date: '2025-12-30', count: 1 },
    { date: '2026-01-05', count: 2 },
  ],
  categories: [
    { id: 'b', name: 'Horror', order: 1, count: 2, averageRating: 3 },
    { id: 'a', name: 'Drama', order: 0, count: 1, averageRating: 4.5 },
  ],
};
const empty: ReviewStatistics = {
  ...sample,
  range: '30d',
  summary: { totalReviews: 0, averageRating: null, busiestMonth: null },
  timeline: { unit: 'day', points: [] },
  activity: [],
  daily: [],
  categories: [],
};

describe('Review statistics panels', () => {
  const theme = chartTheme(false, document.body);
  it('formats Thai dates without shifting the day', () => {
    expect(['2026', '2026-01', '2026-01-05'].map(thaiDate)).toEqual([
      '2026',
      'ม.ค. 2026',
      '5 ม.ค. 2026',
    ]);
    expect(thaiMonth('2025-06')).toBe('มิถุนายน 2025');
  });
  it('covers every count with at most four color steps', () => {
    for (let max = 1; max <= 30; max++) {
      const steps = scaleSteps(max);
      expect(steps.length).toBe(Math.min(4, max));
      expect(steps[0].min).toBe(1);
      expect(steps[steps.length - 1].max).toBe(max);
      steps
        .slice(1)
        .forEach((step, index) => expect(step.min).toBe(steps[index].max + 1));
    }
  });
  it('keeps category colors by category and combines small ones', () => {
    expect(donutSlices(sample.categories, theme)[0].color).toBe(
      theme.categories[1],
    );
    const many = Array.from({ length: 9 }, (_, order) => ({
      id: `${order}`,
      name: `${order}`,
      order,
      count: 9 - order,
      averageRating: 3,
    }));
    const slices = donutSlices(many, theme);
    expect(slices.length).toBe(7);
    expect(slices[6].value).toBe(3 + 2 + 1);
  });
  it('offers the years with reviews and filters the calendar', () => {
    expect(reviewYears(sample)).toEqual(['2026', '2025']);
    expect(calendarPanel(sample, theme, '2025').rows).toEqual([
      ['30 ธ.ค. 2025', 1],
    ]);
  });
  it('gives every panel a table with matching columns', () => {
    for (const panel of statisticsPanels(sample, theme, '2026'))
      for (const row of panel.rows)
        expect(row.length).withContext(panel.id).toBe(panel.columns.length);
  });
});

describe('Review statistics page', () => {
  let fixture: ComponentFixture<ReviewStatisticsComponent>;
  let http: HttpTestingController;
  const dark = signal(false);
  const page = () => fixture.nativeElement as HTMLElement;
  const answer = (range: string, data: ReviewStatistics) => {
    http
      .expectOne((request) => request.params.get('range') === range)
      .flush({ data });
    fixture.detectChanges();
  };
  const choose = (index: number) => {
    page()
      .querySelectorAll<HTMLButtonElement>('.range-filter button')
      [index].click();
    fixture.detectChanges();
  };
  beforeEach(() => {
    dark.set(false);
    TestBed.configureTestingModule({
      imports: [
        ReviewStatisticsComponent,
        HttpClientTestingModule,
        RouterTestingModule,
      ],
      providers: [{ provide: ThemeService, useValue: { dark } }],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ReviewStatisticsComponent);
    fixture.detectChanges();
  });
  afterEach(() => {
    fixture.destroy();
    http.verify();
  });

  it('draws every section', () => {
    answer('all', sample);
    expect(page().querySelector('.kpis')?.textContent).toContain('มกราคม 2026');
    expect(page().querySelectorAll('rb-chart svg').length).toBe(7);
  });
  it('updates every section when the time filter changes', () => {
    answer('all', sample);
    choose(0);
    answer('30d', empty);
    expect(page().querySelectorAll('rb-chart').length).toBe(0);
    expect(page().textContent).toContain('ยังไม่มีรีวิวในช่วงเวลานี้');
  });
  it('ignores the answer for a filter that is no longer selected', () => {
    choose(0);
    choose(1);
    const requests = http.match(() => true);
    expect(requests.map((request) => request.cancelled)).toEqual([
      true,
      true,
      false,
    ]);
    requests[2].flush({ data: { ...sample, range: 'year' } });
  });
  it('can retry after an error', () => {
    http.expectOne(() => true).error(new ProgressEvent('error'));
    fixture.detectChanges();
    page().querySelector<HTMLButtonElement>('.state-panel button')!.click();
    answer('all', sample);
    expect(page().querySelector('[role="alert"]')).toBeNull();
    expect(page().querySelectorAll('rb-chart').length).toBe(7);
  });
  it('redraws in the dark theme colors', () => {
    answer('all', sample);
    dark.set(true);
    fixture.detectChanges();
    expect(page().querySelector('rb-chart')!.innerHTML.toLowerCase()).toMatch(
      /#86bd72|134,\s*189,\s*114/,
    );
  });
});
