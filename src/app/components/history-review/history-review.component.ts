import { CommonModule, registerLocaleData } from '@angular/common';
import thai from '@angular/common/locales/th';
import {
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  inject,
} from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  EMPTY,
  Subject,
  catchError,
  combineLatest,
  finalize,
  of,
  startWith,
  switchMap,
  tap,
} from 'rxjs';
import {
  BookReview,
  BookReviewService,
} from '../../services/book-review.service';
import { CatalogService } from '../../services/catalog.service';
import { AlertService } from '../../services/alert.service';
import { ConfirmService } from '../../services/confirm.service';
import { UserRegisterService } from '../../services/user-register.service';
import { apiErrorMessage, pageNumbers } from '../../services/api-feedback';
import { createReviewForm } from '../../services/review-form';
import { CleanTextDirective } from '../../forms/clean-text.directive';
import { NumberFormatDirective } from '../../forms/number-format.directive';
import { StyledSelectComponent } from '../styled-select/styled-select.component';
registerLocaleData(thai);
@Component({
  selector: 'app-history-review',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule, StyledSelectComponent, CleanTextDirective, NumberFormatDirective],
  templateUrl: './history-review.component.html',
  styleUrls: ['../workspace-page.css', './history-review.component.css'],
})
export class HistoryReviewComponent implements OnInit {
  protected readonly auth = inject(UserRegisterService);
  protected readonly catalog = inject(CatalogService);
  private readonly service = inject(BookReviewService);
  private readonly route = inject(ActivatedRoute);
  protected readonly router = inject(Router);
  private readonly alerts = inject(AlertService);
  private readonly confirm = inject(ConfirmService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reload$ = new Subject<void>();
  protected readonly allReviews =
    this.route.snapshot.data['allReviews'] === true;
  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly form = createReviewForm();
  protected readonly sortOptions = [
    { value: 'reviewedAt:desc', label: 'รีวิวล่าสุด' },
    { value: 'rating:desc', label: 'คะแนนสูงสุด' },
    { value: 'rating:asc', label: 'คะแนนต่ำสุด' },
  ];
  protected items: BookReview[] = [];
  protected page = 1;
  protected pageCount = 0;
  protected total = 0;
  protected sort = 'reviewedAt:desc';
  protected loading = true;
  protected error = '';
  protected pending = false;
  protected saving = false;
  protected editing: BookReview | null = null;
  protected mutationError = '';
  protected get pages(): number[] {
    return pageNumbers(this.page, this.pageCount);
  }
  isSaving(): boolean {
    return this.saving;
  }
  hasUnsavedChanges(): boolean {
    return !!this.editing && this.form.dirty;
  }
  @HostListener('window:beforeunload', ['$event']) beforeUnload(
    event: BeforeUnloadEvent,
  ): void {
    if (this.isSaving() || this.hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }
  ngOnInit(): void {
    combineLatest([
      this.route.queryParamMap,
      this.reload$.pipe(startWith(undefined)),
    ])
      .pipe(
        tap(([params]) => {
          this.loading = true;
          this.error = '';
          const page = Number(params.get('page') || 1);
          this.page = Number.isSafeInteger(page) && page > 0 ? page : 1;
          this.sort = this.sortOptions.some(
            (option) => option.value === params.get('sort'),
          )
            ? params.get('sort')!
            : 'reviewedAt:desc';
          this.search.setValue((params.get('search') || '').slice(0, 200), {
            emitEvent: false,
          });
        }),
        switchMap(() =>
          this.service
            .getHistory(
              this.allReviews,
              this.page,
              this.search.value.trim(),
              this.sort,
            )
            .pipe(
              catchError((error) => {
                this.error = apiErrorMessage(error);
                this.alerts.error('โหลดประวัติรีวิวไม่สำเร็จ', this.error);
                return of(null);
              }),
            ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => {
        this.loading = false;
        if (!response) return;
        this.items = response.data;
        this.total = response.meta.pagination.total;
        this.pageCount = response.meta.pagination.pageCount;
        if (this.page > Math.max(1, this.pageCount))
          this.changePage(Math.max(1, this.pageCount));
      });
  }
  protected reload(): void {
    if (!this.pending) this.reload$.next();
  }
  protected filter(sort = this.sort): void {
    if (this.pending || this.editing) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        search: this.search.value.trim() || null,
        sort,
        page: null,
      },
    });
  }
  protected clearSearch(): void {
    this.search.setValue('');
    this.filter();
  }
  protected changePage(page: number): void {
    if (this.pending || this.editing) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: page > 1 ? page : null },
      queryParamsHandling: 'merge',
    });
  }
  protected edit(item: BookReview): void {
    if (this.pending || this.editing) return;
    this.editing = item;
    this.mutationError = '';
    this.form.reset({ comment: item.comment, rating: Number(item.rating) });
    setTimeout(() => document.getElementById('history-comment')?.focus());
  }
  protected cancelEdit(): void {
    if (this.pending) return;
    this.editing = null;
    this.form.reset();
    this.mutationError = '';
  }
  protected save(): void {
    if (!this.editing || this.pending) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.alerts.warning(
        'ตรวจสอบรีวิวอีกครั้ง',
        'กรุณาระบุข้อความและคะแนนให้ถูกต้อง',
      );
      return;
    }
    if (!this.form.dirty) {
      this.cancelEdit();
      return;
    }
    const item = this.editing;
    const data = {
      comment: this.form.controls.comment.value.trim(),
      rating: this.form.controls.rating.value!,
    };
    this.pending = true;
    this.mutationError = '';
    this.confirm
      .ask({
        title: 'บันทึกการแก้ไขรีวิว?',
        detail: `หนังสือ: ${item.book?.title || 'ไม่พบหนังสือ'}\nคะแนนใหม่: ${data.rating} / 5\n${this.allReviews ? 'การแก้ไขนี้จะเปลี่ยนรีวิวของผู้เขียนที่แสดงอยู่' : 'รีวิวของคุณจะอัปเดตทันทีหลังบันทึก'}`,
        label: 'บันทึกการแก้ไข',
      })
      .pipe(
        switchMap((confirmed) => {
          if (!confirmed) return EMPTY;
          this.saving = true;
          return this.service.updateReview(item.documentId, data);
        }),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.pending = false;
          this.saving = false;
        }),
      )
      .subscribe({
        next: () => {
          this.editing = null;
          this.form.reset();
          this.alerts.success(
            'แก้ไขรีวิวแล้ว',
            'ข้อความและคะแนนของคุณได้รับการอัปเดต',
          );
          this.reload$.next();
        },
        error: (error) => {
          this.mutationError = apiErrorMessage(error);
          this.alerts.error('แก้ไขรีวิวไม่สำเร็จ', this.mutationError);
        },
      });
  }
  protected remove(item: BookReview): void {
    if (this.pending || this.editing) return;
    this.pending = true;
    this.confirm
      .ask({
        title: 'ลบรีวิวนี้?',
        detail: `หนังสือ: ${item.book?.title || 'ไม่พบหนังสือ'}\nรีวิวและคะแนนนี้จะถูกลบออกจากหนังสือ และไม่สามารถย้อนคืนได้`,
        label: 'ลบรีวิว',
        danger: true,
      })
      .pipe(
        switchMap((confirmed) => {
          if (!confirmed) return EMPTY;
          this.saving = true;
          return this.service.deleteReview(item.documentId);
        }),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.pending = false;
          this.saving = false;
        }),
      )
      .subscribe({
        next: () => {
          this.alerts.success('ลบรีวิวแล้ว', 'คะแนนรวมของหนังสือจะคำนวณใหม่');
          this.reload$.next();
        },
        error: (error) =>
          this.alerts.error('ลบรีวิวไม่สำเร็จ', apiErrorMessage(error)),
      });
  }
  protected imageError(event: Event): void {
    (event.target as HTMLImageElement).src =
      'assets/images/book-placeholder.svg';
  }
  protected track(_index: number, item: BookReview): string {
    return item.documentId;
  }
}
