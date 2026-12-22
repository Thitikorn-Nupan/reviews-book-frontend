import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, timeout } from 'rxjs';
import { environment } from '../../environments/environment';

export type StatisticsRange = '30d' | 'year' | 'all';

export interface CategoryStatistics {
  /** null for books without a category. */
  id: string | null;
  name: string;
  /** Position among all categories; the same in every range. */
  order: number;
  count: number;
  averageRating: number;
}
/** Calculated by the backend. Dates and hours are in Thai time. */
export interface ReviewStatistics {
  range: StatisticsRange;
  /** YYYY-MM-DD */
  from: string | null;
  to: string;
  updatedAt: string;
  summary: {
    totalReviews: number;
    averageRating: number | null;
    busiestMonth: { month: string; count: number } | null;
  };
  timeline: {
    unit: 'day' | 'month' | 'year';
    points: { period: string; count: number; averageRating: number | null }[];
  };
  ratings: { stars: number; count: number }[];
  /** weekday: 0 = Monday. Only slots with reviews are listed. */
  activity: { weekday: number; startHour: number; count: number }[];
  /** Only days with reviews are listed, oldest first. */
  daily: { date: string; count: number }[];
  categories: CategoryStatistics[];
}

@Injectable({ providedIn: 'root' })
export class ReviewStatisticsService {
  private readonly http = inject(HttpClient);

  get(range: StatisticsRange): Observable<ReviewStatistics> {
    return this.http
      .get<{
        data: ReviewStatistics;
      }>(`${environment.baseUrl}/reviews/statistics`, { params: { range } })
      .pipe(
        timeout(15000),
        map((response) => response.data),
      );
  }
}
