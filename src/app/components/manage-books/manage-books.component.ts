import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core';
import {FormControl, FormsModule, ReactiveFormsModule} from '@angular/forms';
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
  CatalogBook,
  CatalogCategory,
  CatalogService,
} from '../../services/catalog.service';
import { BookManagementService } from '../../services/book-management.service';
import { AlertService } from '../../services/alert.service';
import { ConfirmService } from '../../services/confirm.service';
import { apiErrorMessage, pageNumbers } from '../../services/api-feedback';
import { AddBookComponent } from '../add-book/add-book.component';
import { BookWorkspaceService } from '../../services/book-workspace.service';
import { CleanTextDirective } from '../../forms/clean-text.directive';
import { StyledSelectComponent } from '../styled-select/styled-select.component';
@Component({
  selector: 'app-manage-books',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    AddBookComponent,
    StyledSelectComponent,
    FormsModule,
    CleanTextDirective,
  ],
  templateUrl: './manage-books.component.html',
  styleUrls: ['../workspace-page.css', './manage-books.component.css'],
})
export class ManageBooksComponent implements OnInit {
  protected readonly catalog = inject(CatalogService);
  private readonly service = inject(BookManagementService);
  private readonly route = inject(ActivatedRoute);
  protected readonly router = inject(Router);
  private readonly alerts = inject(AlertService);
  private readonly confirm = inject(ConfirmService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reload$ = new Subject<void>();
  private readonly workspace = inject(BookWorkspaceService);
  @ViewChild(AddBookComponent) private editor?: AddBookComponent;
  protected editorId: string | null = null;
  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly sortOptions = [
    { value: 'createdAt:desc', label: 'เพิ่มล่าสุด' },
    { value: 'title:asc', label: 'ชื่อหนังสือ A–Z' },
    { value: 'price:asc', label: 'ราคาต่ำไปสูง' },
    { value: 'price:desc', label: 'ราคาสูงไปต่ำ' },
  ];
  protected items: CatalogBook[] = [];
  protected categories: CatalogCategory[] = [];
  protected get categoryOptions() {
    return [
      { value: '', label: 'ทุกหมวดหนังสือ' },
      ...this.categories.map((category) => ({
        value: category.documentId,
        label: category.type,
      })),
    ];
  }
  protected category = '';
  protected categoriesError = false;
  protected page = 1;
  protected pageCount = 0;
  protected total = 0;
  protected sort = 'createdAt:desc';
  protected loading = true;
  protected error = '';
  protected pending = false;
  protected saving = false;
  protected get pages(): number[] {
    return pageNumbers(this.page, this.pageCount);
  }
  isSaving(): boolean {
    return this.saving || !!this.editor?.isSaving();
  }
  hasUnsavedChanges(): boolean {
    return !!this.editor?.hasUnsavedChanges();
  }
  ngOnInit(): void {
    this.workspace.createRequests
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.openEditor(''));
    this.loadCategories();
    combineLatest([
      this.route.queryParamMap,
      this.reload$.pipe(startWith(undefined)),
    ])
      .pipe(
        tap(([params]) => {
          const editor = params.get('create') === '1' ? '' : params.get('edit');
          if (editor !== null) this.openEditor(editor, true);
          this.loading = true;
          this.error = '';
          const page = Number(params.get('page') || 1);
          this.page = Number.isSafeInteger(page) && page > 0 ? page : 1;
          this.sort = this.sortOptions.some(
            (option) => option.value === params.get('sort'),
          )
            ? params.get('sort')!
            : 'createdAt:desc';
          this.category = params.get('category') || '';
          this.search.setValue((params.get('search') || '').slice(0, 200), {
            emitEvent: false,
          });
        }),
        switchMap(() =>
          this.catalog
            .getBooks(
              this.category,
              this.page,
              this.search.value.trim(),
              this.sort,
            )
            .pipe(
              catchError((error) => {
                this.error = apiErrorMessage(error);
                this.alerts.error('โหลดหนังสือไม่สำเร็จ', this.error);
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
  protected openEditor(id: string, fromRoute = false): void {
    const clearRoute = () => {
      if (fromRoute)
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { create: null, edit: null },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
    };
    if (this.pending || this.isSaving()) {
      this.alerts.warning('กำลังทำรายการ', 'กรุณารอให้บันทึกเสร็จก่อน');
      clearRoute();
      return;
    }
    const show = () => {
      this.editorId = id;
      clearRoute();
      setTimeout(() =>
        document
          .getElementById('book-editor-heading')
          ?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
      );
    };
    if (this.editorId !== id && this.hasUnsavedChanges())
      this.confirm
        .ask({
          title: 'เปลี่ยนรายการที่แก้ไข?',
          detail:
            'ข้อมูลที่แก้ไขยังไม่ได้บันทึก คุณต้องการละทิ้งการแก้ไขและเปิดรายการใหม่หรือไม่?',
          label: 'เปิดรายการใหม่',
        })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((answer) => {
          if (answer) show();
          else clearRoute();
        });
    else show();
  }
  protected closeEditor(): void {
    if (this.isSaving()) return;
    if (this.hasUnsavedChanges())
      this.confirm
        .ask({
          title: 'ปิดฟอร์มนี้?',
          detail:
            'ข้อมูลที่แก้ไขยังไม่ได้บันทึก คุณต้องการละทิ้งการแก้ไขหรือไม่?',
          label: 'ปิดฟอร์ม',
        })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((answer) => {
          if (answer) this.editorId = null;
        });
    else this.editorId = null;
  }
  protected saved(): void {
    const created = this.editorId === '';
    this.editorId = null;
    if (created)
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { sort: 'createdAt:desc' },
      });
    this.reload$.next();
  }
  protected loadCategories(): void {
    this.categoriesError = false;
    this.catalog
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (categories) => (this.categories = categories),
        error: () => (this.categoriesError = true),
      });
  }
  protected reload(): void {
    if (!this.pending) this.reload$.next();
  }
  protected filter(category = this.category, sort = this.sort): void {
    if (this.pending) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        search: this.search.value.trim() || null,
        sort,
        category: category || null,
        page: null,
      },
    });
  }
  protected clearFilters(): void {
    this.search.setValue('');
    this.filter('', 'createdAt:desc');
  }
  protected changePage(page: number): void {
    if (this.pending) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: page > 1 ? page : null },
      queryParamsHandling: 'merge',
    });
  }
  protected remove(book: CatalogBook): void {
    if (this.pending || this.editorId !== null) return;
    this.pending = true;
    this.confirm
      .ask({
        title: 'ลบหนังสือเล่มนี้?',
        detail: `“${book.title}”\nหนังสือและรีวิวทั้งหมดที่เกี่ยวข้อง (${book.totalReviews} รีวิวในรายการล่าสุด) จะถูกลบอย่างถาวร\nโปรดตรวจสอบชื่อหนังสือก่อนยืนยัน`,
        label: 'ลบหนังสือและรีวิว',
        danger: true,
      })
      .pipe(
        switchMap((confirmed) => {
          if (!confirmed) return EMPTY;
          this.saving = true;
          return this.service.delete(book.documentId);
        }),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.pending = false;
          this.saving = false;
        }),
      )
      .subscribe({
        next: () => {
          this.alerts.success(
            'ลบหนังสือแล้ว',
            `นำ “${book.title}” และรีวิวที่เกี่ยวข้องออกจากชั้นหนังสือแล้ว`,
          );
          this.reload$.next();
        },
        error: (error) =>
          this.alerts.error('ลบหนังสือไม่สำเร็จ', apiErrorMessage(error)),
      });
  }
  protected imageError(event: Event): void {
    (event.target as HTMLImageElement).src =
      'assets/images/book-placeholder.svg';
  }
  protected track(_index: number, item: CatalogBook): string {
    return item.documentId;
  }
}
