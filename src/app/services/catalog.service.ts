import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { EMPTY, Observable, expand, map, reduce, shareReplay } from 'rxjs';
import { environment } from '../../environments/environment';

export interface CatalogCategory {
  id: number;
  documentId: string;
  type: string;
}
export interface CatalogBook {
  id: number;
  documentId: string;
  title: string;
  description: string | null;
  price: number;
  image: string | null;
  cover?: { url: string; alternativeText?: string | null } | null;
  bookType?: CatalogCategory | null;
  reviews?: {
    id: number;
    comment: string;
    rating: number;
    reviewedAt?: string;
    createdAt: string;
  }[];
  totalReviews: number;
  averageRating: number | null;
}
export interface StrapiList<T> {
  data: T[];
  meta: {
    pagination: {
      page: number;
      pageSize: number;
      pageCount: number;
      total: number;
    };
  };
}

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private categories$?: Observable<CatalogCategory[]>;
  constructor(private readonly http: HttpClient) {}

  getCategories(): Observable<CatalogCategory[]> {
    // Fetch every page: Strapi limits each response to at most 100 categories.
    return (this.categories$ ??= this.categoryPage(1).pipe(
      expand((response) =>
        response.meta.pagination.page < response.meta.pagination.pageCount
          ? this.categoryPage(response.meta.pagination.page + 1)
          : EMPTY,
      ),
      reduce(
        (categories, response) => [...categories, ...response.data],
        [] as CatalogCategory[],
      ),
      shareReplay({ bufferSize: 1, refCount: false }),
    ));
  }

  private categoryPage(page: number): Observable<StrapiList<CatalogCategory>> {
    return this.http.get<StrapiList<CatalogCategory>>(
      `${environment.baseUrl}/book-types`,
      {
        params: {
          sort: 'type:asc',
          'pagination[pageSize]': 100,
          'pagination[page]': page,
        },
      },
    );
  }

  getBooks(
    category: string,
    page: number,
    search: string,
    sort: string,
  ): Observable<StrapiList<CatalogBook>> {
    let params = new HttpParams()
      .set('populate[0]', 'cover')
      .set('populate[1]', 'bookType')
      .set('pagination[page]', page)
      .set('pagination[pageSize]', 12)
      .set('sort[0]', sort)
      .set('sort[1]', 'documentId:asc');
    if (category)
      params = params.set('filters[bookType][documentId][$eq]', category);
    if (search) params = params.set('filters[title][$containsi]', search);
    return this.http.get<StrapiList<CatalogBook>>(
      `${environment.baseUrl}/books`,
      { params },
    );
  }

  getBook(documentId: string): Observable<CatalogBook> {
    return this.http
      .get<{ data: CatalogBook }>(
        `${environment.baseUrl}/books/${encodeURIComponent(documentId)}`,
        {
          params: {
            'populate[0]': 'cover',
            'populate[1]': 'bookType',
          },
        },
      )
      .pipe(map((response) => response.data));
  }

  imageUrl(book: CatalogBook): string {
    const url = book.cover?.url || book.image;
    if (!url) return 'assets/images/book-placeholder.svg';
    if (/^https?:\/\//i.test(url)) {
      const parsed = new URL(url);
      // Migrated covers already exist in this frontend's assets directory.
      if (
        ['thitikorn-nupan.com', 'www.thitikorn-nupan.com'].includes(
          parsed.hostname,
        ) &&
        /^\/assets\/books\/[\w-]+\.(jpg|jpeg|png|webp)$/i.test(parsed.pathname)
      )
        return parsed.pathname;
      return url;
    }
    if (url.startsWith('/uploads/'))
      return environment.baseUrl.replace(/\/api\/?$/, '') + url;
    return 'assets/images/book-placeholder.svg';
  }
}
