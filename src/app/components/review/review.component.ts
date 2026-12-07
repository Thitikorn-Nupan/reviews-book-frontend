import { registerLocaleData } from '@angular/common';
import thai from '@angular/common/locales/th';
import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  BehaviorSubject,
  Subject,
  catchError,
  combineLatest,
  finalize,
  of,
  startWith,
  switchMap,
  takeUntil,
  tap,
} from 'rxjs';
import { CatalogBook, CatalogService } from '../../services/catalog.service';
import {
  BookReview,
  BookReviewService,
} from '../../services/book-review.service';

registerLocaleData(thai);

@Component({
  selector: 'app-review',
  templateUrl: './review.component.html',
  styleUrls: ['./review-form.css', './review.component.css'],
})
export class ReviewComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly reload$ = new Subject<void>();
  private readonly cancelSubmission$ = new Subject<void>();
  private readonly reviewQuery$ = new BehaviorSubject<{
    id: string;
    page: number;
    sort: string;
  } | null>(null);
  @ViewChild('reviewsHeading') private reviewsHeading?: ElementRef<HTMLElement>;
  protected book: CatalogBook | null = null;
  protected loading = true;
  protected bookError = '';
  protected notFound = false;
  protected reviews: BookReview[] = [];
  protected reviewsLoading = false;
  protected reviewsError = '';
  protected reviewPage = 1;
  protected reviewPageCount = 0;
  protected reviewSort = 'reviewedAt:desc';
  protected readonly sortOptions = [
    { value: 'reviewedAt:desc', label: 'รีวิวล่าสุด' },
    { value: 'rating:desc', label: 'คะแนนสูงสุด' },
    { value: 'rating:asc', label: 'คะแนนต่ำสุด' },
  ];
  protected readonly stars = [1, 2, 3, 4, 5];
  protected checkingSession = false;
  protected member = '';
  protected canReview = false;
  protected sessionError = false;
  protected submitting = false;
  protected submitError = '';
  protected success = '';
  private token = '';
  protected readonly form = new FormGroup({
    comment: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(10000),
        (control) => (control.value.trim() ? null : { blank: true }),
      ],
    }),
    rating: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0),
      Validators.max(5),
      (control) =>
        control.value === null ||
        Math.abs(
          Number(control.value) * 10 - Math.round(Number(control.value) * 10),
        ) < 1e-8
          ? null
          : { precision: true },
    ]),
  });

  constructor(
    private readonly route: ActivatedRoute,
    protected readonly catalog: CatalogService,
    private readonly service: BookReviewService,
  ) {}

  ngOnInit(): void {
    this.checkSession();
    this.reviewQuery$
      .pipe(
        switchMap((query) => {
          if (!query) return of(null);
          this.reviewsLoading = true;
          this.reviewsError = '';
          return this.service.getReviews(query.id, query.page, query.sort).pipe(
            catchError(() => {
              this.reviewsError = 'โหลดรีวิวไม่สำเร็จ กรุณาลองอีกครั้ง';
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => {
        this.reviewsLoading = false;
        if (!response) return;
        this.reviews = response.data;
        this.reviewPageCount = response.meta.pagination.pageCount;
        if (this.reviewPage > Math.max(1, this.reviewPageCount))
          this.loadReviews(this.reviewPageCount || 1);
      });
    combineLatest([
      this.route.queryParamMap,
      this.reload$.pipe(startWith(undefined)),
    ])
      .pipe(
        tap(() => {
          this.cancelSubmission$.next();
          this.reviewQuery$.next(null);
          this.book = null;
          this.loading = true;
          this.bookError = '';
          this.notFound = false;
          this.reviews = [];
          this.reviewPage = 1;
          this.reviewSort = 'reviewedAt:desc';
          this.success = '';
          this.submitError = '';
          this.form.reset();
        }),
        switchMap(([params]) =>
          this.service
            .getBook(params.get('documentId'), params.get('bid'))
            .pipe(
              catchError((error: HttpErrorResponse) => {
                this.notFound = error.status === 404;
                this.bookError = this.notFound
                  ? 'ไม่พบหนังสือเล่มนี้'
                  : 'โหลดรายละเอียดหนังสือไม่สำเร็จ';
                return of(null);
              }),
            ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((book) => {
        this.book = book;
        this.loading = false;
        if (book) this.loadReviews(1);
      });
  }

  protected checkSession(): void {
    try {
      const stored = JSON.parse(
        sessionStorage.getItem('jwtResponse') || 'null',
      );
      this.token = stored?.token || stored?.jwt || '';
    } catch {
      this.token = '';
    }
    if (!this.token) return;
    this.checkingSession = true;
    this.sessionError = false;
    this.service
      .getMember(this.token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (member) => {
          this.member = member.username;
          this.canReview = true;
          this.checkingSession = false;
        },
        error: (error: HttpErrorResponse) => {
          this.checkingSession = false;
          this.canReview = false;
          this.sessionError = error.status !== 401 && error.status !== 403;
        },
      });
  }

  protected loadReviews(page = 1): void {
    if (!this.book) return;
    this.reviewPage = page;
    this.reviewQuery$.next({
      id: this.book.documentId,
      page,
      sort: this.reviewSort,
    });
  }
  protected sortReviews(sort: string): void {
    this.reviewSort = sort;
    this.loadReviews();
  }
  protected changeReviewPage(page: number): void {
    if (
      this.reviewsLoading ||
      page < 1 ||
      page > this.reviewPageCount ||
      page === this.reviewPage
    )
      return;
    this.loadReviews(page);
    this.scrollToReviews();
  }
  protected scrollToReviews(): void {
    this.reviewsHeading?.nativeElement.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }
  protected get pages(): number[] {
    const start = Math.max(
      1,
      Math.min(this.reviewPage - 2, this.reviewPageCount - 4),
    );
    return Array.from(
      { length: Math.min(5, this.reviewPageCount) },
      (_, index) => start + index,
    );
  }
  protected retryBook(): void {
    this.reload$.next();
  }
  protected onSubmit(): void {
    if (this.submitting || !this.book || !this.canReview) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const bookId = this.book.documentId;
    this.submitting = true;
    this.submitError = '';
    this.success = '';
    this.service
      .createReview(
        bookId,
        this.form.controls.comment.value.trim(),
        this.form.controls.rating.value!,
        this.token,
      )
      .pipe(
        takeUntil(this.cancelSubmission$),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.submitting = false)),
      )
      .subscribe({
        next: () => {
          this.form.reset();
          this.success = 'บันทึกรีวิวแล้ว ขอบคุณที่แบ่งปันมุมมองของคุณ';
          this.reviewSort = 'reviewedAt:desc';
          this.loadReviews();
          this.catalog
            .getBook(bookId)
            .pipe(
              takeUntil(this.cancelSubmission$),
              takeUntilDestroyed(this.destroyRef),
            )
            .subscribe({
              next: (book) => (this.book = book),
              error: () =>
                (this.success =
                  'บันทึกรีวิวแล้ว แต่ยังอัปเดตคะแนนรวมไม่ได้ กรุณาโหลดหน้าใหม่'),
            });
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 401 || error.status === 403) {
            this.canReview = false;
            this.submitError = 'เซสชันหมดอายุหรือไม่มีสิทธิ์เขียนรีวิว กรุณาเข้าสู่ระบบอีกครั้ง';
          } else
            this.submitError = 'บันทึกรีวิวไม่สำเร็จ ข้อความของคุณยังอยู่ กรุณาลองอีกครั้ง';
        },
      });
  }
  protected imageError(event: Event): void {
    const image = event.target as HTMLImageElement;
    if (!image.src.endsWith('book-placeholder.svg'))
      image.src = 'assets/images/book-placeholder.svg';
  }
  protected trackReview(_index: number, review: BookReview): string {
    return review.documentId;
  }
}
