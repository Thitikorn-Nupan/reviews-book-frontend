import { Injectable } from '@angular/core';
import {
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
} from '@angular/common/http';
import { Observable, map, switchMap, throwError } from 'rxjs';
import { CatalogBook, CatalogService, StrapiList } from './catalog.service';
import { environment } from '../../environments/environment';
import { timeout } from 'rxjs';

export interface BookReview {
  id: number;
  documentId: string;
  comment: string;
  rating: number;
  reviewedAt: string;
  createdAt: string;
  book?: CatalogBook | null;
  author?: { id: number; documentId: string; username: string } | null;
}

@Injectable({ providedIn: 'root' })
export class BookReviewService {
  getHistory(
    all: boolean,
    page: number,
    search: string,
    sort: string,
  ): Observable<StrapiList<BookReview>> {
    const params: Record<string, string | number> = {
      'populate[book][populate][0]': 'cover',
      'populate[book][populate][1]': 'bookType',
      'pagination[page]': page,
      'pagination[pageSize]': 8,
      'sort[0]': sort,
      'sort[1]': 'documentId:asc',
    };
    if (search) {
      params['filters[$or][0][book][title][$containsi]'] = search;
      params['filters[$or][1][comment][$containsi]'] = search;
    }
    return this.http
      .get<StrapiList<BookReview>>(
        `${environment.baseUrl}/reviews${all ? '' : '/mine'}`,
        { params },
      )
      .pipe(timeout(15000));
  }
  updateReview(
    documentId: string,
    data: { comment: string; rating: number },
  ): Observable<BookReview> {
    return this.http
      .put<{ data: BookReview }>(
        `${environment.baseUrl}/reviews/${encodeURIComponent(documentId)}`,
        { data },
      )
      .pipe(
        timeout(15000),
        map((response) => response.data),
      );
  }
  deleteReview(documentId: string): Observable<void> {
    return this.http
      .delete<void>(
        `${environment.baseUrl}/reviews/${encodeURIComponent(documentId)}`,
      )
      .pipe(timeout(15000));
  }
  constructor(
    private readonly http: HttpClient,
    private readonly catalog: CatalogService,
  ) {}

  getBook(
    documentId: string | null,
    recordId: string | null,
  ): Observable<CatalogBook> {
    if (documentId) return this.catalog.getBook(documentId);
    const id = Number(recordId);
    if (!Number.isSafeInteger(id) || id <= 0)
      return throwError(() => new HttpErrorResponse({ status: 404 }));
    return this.http
      .get<StrapiList<CatalogBook>>(`${environment.baseUrl}/books`, {
        params: { 'filters[id][$eq]': id, 'pagination[pageSize]': 1 },
      })
      .pipe(
        switchMap((response) =>
          response.data[0]
            ? this.catalog.getBook(response.data[0].documentId)
            : throwError(() => new HttpErrorResponse({ status: 404 })),
        ),
      );
  }

  getReviews(
    documentId: string,
    page: number,
    sort: string,
  ): Observable<StrapiList<BookReview>> {
    return this.http.get<StrapiList<BookReview>>(
      `${environment.baseUrl}/reviews`,
      {
        params: {
          'filters[book][documentId][$eq]': documentId,
          'pagination[page]': page,
          'pagination[pageSize]': 6,
          'sort[0]': sort,
          'sort[1]': 'documentId:asc',
        },
      },
    );
  }

  createReview(
    documentId: string,
    comment: string,
    rating: number,
    token: string,
  ): Observable<BookReview> {
    return this.http
      .post<{ data: BookReview }>(
        `${environment.baseUrl}/reviews`,
        {
          data: { book: documentId, comment, rating },
        },
        { headers: this.headers(token) },
      )
      .pipe(map((response) => response.data));
  }

  private headers(token: string): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }
}
