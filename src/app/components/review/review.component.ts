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
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AlertService } from '../../services/alert.service';
import { ConfirmService } from '../../services/confirm.service';
import { apiErrorMessage } from '../../services/api-feedback';
import { createReviewForm } from '../../services/review-form';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { UserRegisterService } from '../../services/user-register.service';
import {
  BehaviorSubject,
  EMPTY,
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
  protected readonly auth = inject(UserRegisterService);
  private readonly alerts = inject(AlertService);
  private readonly confirm = inject(ConfirmService);
  protected readonly router = inject(Router);
  private readonly member$ = toObservable(this.auth.user);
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
  protected readonly form = createReviewForm();
  isSaving(): boolean {
    return this.submitting;
  }
  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  constructor(
    private readonly route: ActivatedRoute,
    protected readonly catalog: CatalogService,
    private readonly service: BookReviewService,
  ) {}

  ngOnInit(): void {
    this.member$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((user) => {
      this.member = user?.username || '';
      this.canReview = !!user;
      if (!user) this.cancelSubmission$.next();
    });
    this.reviewQuery$
      .pipe(
        switchMap((query) => {
          if (!query) return of(null);
          this.reviewsLoading = true;
          this.reviewsError = '';
          return this.service.getReviews(query.id, query.page, query.sort).pipe(
            catchError(() => {
              this.reviewsError = 'โหลดรีวิวไม่สำเร็จ กรุณาลองอีกครั้ง';
              this.alerts.error(
                'โหลดรีวิวไม่สำเร็จ',
                'กรุณาลองโหลดรายการอีกครั้ง',
              );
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
                this.alerts.error(
                  this.bookError,
                  this.notFound
                    ? 'ลองเลือกหนังสือเล่มอื่นจากชั้นหนังสือ'
                    : 'กรุณาลองอีกครั้ง',
                );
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
    this.checkingSession = true;
    this.sessionError = false;
    this.auth
      .restore()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (member) => {
          this.member = member?.username || '';
          this.canReview = !!member;
          this.sessionError = !member && !!this.auth.notice();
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
    if (this.form.invalid) {
      this.alerts.warning(
        'ตรวจสอบรีวิวอีกครั้ง',
        'กรุณาระบุคะแนนและข้อความรีวิวให้ถูกต้อง',
      );
      return;
    }
    const bookId = this.book.documentId;
    const comment = this.form.controls.comment.value.trim();
    const rating = this.form.controls.rating.value!;
    this.submitting = true;
    this.submitError = '';
    this.success = '';
    this.confirm
      .ask({
        title: 'แบ่งปันรีวิวของคุณ?',
        detail: `หนังสือ: ${this.book.title}\nคะแนน: ${rating} / 5\nรีวิวของคุณจะเผยแพร่ให้นักอ่านคนอื่นเห็น และแก้ไขภายหลังได้ในประวัติรีวิว`,
        label: 'ยืนยันเผยแพร่รีวิว',
      })
      .pipe(
        switchMap((confirmed) =>
          confirmed
            ? this.service.createReview(
                bookId,
                comment,
                rating,
                this.auth.token,
              )
            : EMPTY,
        ),
        takeUntil(this.cancelSubmission$),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.submitting = false)),
      )
      .subscribe({
        next: () => {
          this.form.reset();
          this.success = 'บันทึกรีวิวแล้ว ขอบคุณที่แบ่งปันมุมมองของคุณ';
          this.alerts.success(
            'เผยแพร่รีวิวแล้ว',
            'ขอบคุณที่แบ่งปันมุมมอง แก้ไขหรือลบได้ในประวัติรีวิวของฉัน',
          );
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
              error: () => {
                this.success =
                  'บันทึกรีวิวแล้ว แต่ยังอัปเดตคะแนนรวมไม่ได้ กรุณาโหลดหน้าใหม่';
                this.alerts.warning(
                  'บันทึกรีวิวแล้ว',
                  'ยังโหลดคะแนนรวมไม่ได้ กรุณาโหลดหน้าใหม่โดยไม่ต้องส่งรีวิวซ้ำ',
                );
              },
            });
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 401 || error.status === 403) {
            this.canReview = false;
            this.submitError =
              'เซสชันหมดอายุหรือไม่มีสิทธิ์เขียนรีวิว กรุณาเข้าสู่ระบบอีกครั้ง';
          } else
            this.submitError =
              'บันทึกรีวิวไม่สำเร็จ ข้อความของคุณยังอยู่ กรุณาลองอีกครั้ง';
          this.alerts.error('บันทึกรีวิวไม่สำเร็จ', apiErrorMessage(error));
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
