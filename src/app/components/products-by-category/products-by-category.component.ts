import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  Subject,
  catchError,
  combineLatest,
  debounceTime,
  forkJoin,
  timer,
  map,
  of,
  startWith,
  switchMap,
} from 'rxjs';
import {
  CatalogBook,
  CatalogCategory,
  CatalogService,
  StrapiList,
} from '../../services/catalog.service';

@Component({
  selector: 'app-products-by-category',
  templateUrl: './products-by-category.component.html',
  styleUrl: './products-by-category.component.css',
})
export class ProductsByCategoryComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh$ = new Subject<void>();
  private readonly search$ = new Subject<string>();
  protected categories: CatalogCategory[] = [];
  protected books: CatalogBook[] = [];
  protected category = '';
  protected search = '';
  protected sort = 'title:asc';
  protected page = 1;
  protected total = 0;
  protected pageCount = 0;
  protected loading = true;
  protected paginationLoading = false;
  @ViewChild('results') private results?: ElementRef<HTMLElement>;
  protected readonly sortOptions = [
    { value: 'title:asc', label: 'ชื่อหนังสือ A–Z' },
    { value: 'createdAt:desc', label: 'เพิ่มล่าสุด' },
    { value: 'price:asc', label: 'ราคาน้อยไปมาก' },
    { value: 'price:desc', label: 'ราคามากไปน้อย' },
  ];
  protected get categoryOptions() {
    return [
      { value: '', label: 'หนังสือทั้งหมด' },
      ...this.categories.map((item) => ({
        value: item.documentId,
        label: item.type,
      })),
    ];
  }
  protected error = '';
  protected categoryError = false;
  protected readonly skeletons = Array.from({ length: 6 });

  constructor(
    protected readonly catalog: CatalogService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.search$
      .pipe(debounceTime(350), takeUntilDestroyed(this.destroyRef))
      .subscribe((search) => this.navigate({ q: search.trim(), page: null }));
    combineLatest([
      this.route.queryParamMap,
      this.refresh$.pipe(startWith(undefined)),
    ])
      .pipe(
        switchMap(([params]) => {
          this.loading = true;
          this.error = '';
          this.categoryError = false;
          this.search = params.get('q') || '';
          this.sort = [
            'title:asc',
            'createdAt:desc',
            'price:asc',
            'price:desc',
          ].includes(params.get('sort') || '')
            ? params.get('sort')!
            : 'title:asc';
          const requestedPage = Number(params.get('page'));
          this.page =
            Number.isSafeInteger(requestedPage) && requestedPage > 0
              ? requestedPage
              : 1;
          return this.catalog.getCategories().pipe(
            map((categories) => {
              this.categories = categories;
              // Existing numeric category links still resolve through Strapi's record id.
              const requested =
                params.get('category') || params.get('btid') || '';
              this.category =
                categories.find(
                  (item) =>
                    item.documentId === requested ||
                    String(item.id) === requested,
                )?.documentId || requested;
              return true;
            }),
            catchError(() => {
              this.categoryError = true;
              return of(false);
            }),
          );
        }),
        switchMap((ready) => (ready ? this.loadBooks() : of(null))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => this.applyResponse(response));
  }

  private loadBooks() {
    const request = this.catalog
      .getBooks(this.category, this.page, this.search, this.sort)
      .pipe(
        catchError(() => {
          this.error = 'โหลดหนังสือไม่สำเร็จ กรุณาลองอีกครั้ง';
          return of(null);
        }),
      );
    // Give the page transition time to settle even when the local API responds immediately.
    return this.paginationLoading
      ? forkJoin([request, timer(450)]).pipe(map(([response]) => response))
      : request;
  }

  protected changePage(page: number): void {
    if (this.loading || page === this.page || page < 1 || page > this.pageCount)
      return;
    this.paginationLoading = true;
    this.navigate({ page });
    this.results?.nativeElement.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
      block: 'start',
    });
  }

  private applyResponse(response: StrapiList<CatalogBook> | null): void {
    this.loading = false;
    this.paginationLoading = false;
    if (!response) {
      this.books = [];
      this.total = 0;
      this.pageCount = 0;
      return;
    }
    this.books = response.data;
    this.total = response.meta.pagination.total;
    this.pageCount = response.meta.pagination.pageCount;
    if (this.page > Math.max(1, this.pageCount))
      this.navigate({ page: this.pageCount || null });
  }

  protected get categoryName(): string {
    return (
      this.categories.find((item) => item.documentId === this.category)?.type ||
      (this.category ? 'ไม่พบหมวดหมู่นี้' : 'หนังสือทั้งหมด')
    );
  }
  protected get pages(): number[] {
    const start = Math.max(1, Math.min(this.page - 2, this.pageCount - 4));
    return Array.from(
      { length: Math.min(5, this.pageCount) },
      (_, index) => start + index,
    );
  }
  protected searchChanged(value: string): void {
    this.search$.next(value);
  }
  protected navigate(params: Record<string, string | number | null>): void {
    void this.router.navigate(['/books'], {
      queryParams: {
        ...this.route.snapshot.queryParams,
        ...params,
        btid: null,
        type: null,
      },
    });
  }
  protected selectCategory(value: string): void {
    this.navigate({ category: value || null, page: null });
  }
  protected retry(): void {
    this.refresh$.next();
  }
  protected reset(): void {
    void this.router.navigate(['/books']);
  }
  protected imageError(event: Event): void {
    const image = event.target as HTMLImageElement;
    image.onerror = null;
    image.src = 'assets/images/book-placeholder.svg';
  }
}
