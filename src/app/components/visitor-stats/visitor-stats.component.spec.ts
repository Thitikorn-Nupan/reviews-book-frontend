import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { AnalyticsService } from '../../services/analytics.service';
import { VisitorStatsComponent } from './visitor-stats.component';

describe('Persistent visitor statistics', () => {
  it('shows starting totals, opens details and closes them with Escape', async () => {
    const analytics = {
      start: jasmine.createSpy(),
      unavailable: signal(false),
      summary: signal({
        uniqueVisitors: 1001,
        totalSessions: 1002,
        totalPageviews: 1005,
        today: { uniqueVisitors: 1, totalSessions: 2, totalPageviews: 5 },
        baseline: {
          uniqueVisitors: 1000,
          totalSessions: 1000,
          totalPageviews: 1000,
        },
        updatedAt: '2026-12-12T00:00:00Z',
      }),
    };
    await TestBed.configureTestingModule({
      imports: [VisitorStatsComponent, RouterTestingModule],
      providers: [{ provide: AnalyticsService, useValue: analytics }],
    }).compileComponents();
    const fixture = TestBed.createComponent(VisitorStatsComponent);
    fixture.detectChanges();
    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('button');
    expect(
      fixture.nativeElement.querySelector('.visitor-count').textContent,
    ).toContain('1,001');
    expect(analytics.start).toHaveBeenCalledTimes(1);
    button.click();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('.baseline-note').textContent,
    ).toContain('1,000');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.stats-details')).toBeNull();
    fixture.destroy();
  });
});
