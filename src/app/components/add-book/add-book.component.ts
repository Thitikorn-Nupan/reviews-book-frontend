import {CommonModule} from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {
  EMPTY,
  Subject,
  finalize,
  forkJoin,
  of,
  switchMap,
  takeUntil,
  tap,
} from 'rxjs';
import {
  CatalogBook,
  CatalogCategory,
  CatalogService,
} from '../../services/catalog.service';
import {
  BookInput,
  BookManagementService,
} from '../../services/book-management.service';
import {AlertService} from '../../services/alert.service';
import {ConfirmService} from '../../services/confirm.service';
import {apiErrorMessage} from '../../services/api-feedback';
import { CleanTextDirective } from '../../forms/clean-text.directive';
import { NumberFormatDirective } from '../../forms/number-format.directive';
import { noSpecialCharacters, notBlank } from '../../forms/input-rules';
import {StyledSelectComponent} from '../styled-select/styled-select.component';

@Component({
  selector: 'rb-book-editor',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, StyledSelectComponent, CleanTextDirective, NumberFormatDirective],
  templateUrl: './add-book.component.html',
  styleUrls: ['../workspace-page.css', './add-book.component.css'],
})
export class AddBookComponent implements OnInit, OnChanges, OnDestroy {
  private readonly service = inject(BookManagementService);
  protected readonly catalog = inject(CatalogService);
  private readonly alerts = inject(AlertService);
  private readonly confirm = inject(ConfirmService);
  private readonly destroyRef = inject(DestroyRef);
  @ViewChild('coverInput') private coverInput?: ElementRef<HTMLInputElement>;
  @Input() documentId = '';
  @Output() saved = new EventEmitter<CatalogBook>();
  @Output() closed = new EventEmitter<void>();

  protected get editing(): boolean {
    return !!this.documentId;
  }

  private readonly cancelLoad$ = new Subject<void>();
  protected readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(255),
        notBlank,
        noSpecialCharacters,
      ],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)],
    }),
    price: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0),
      Validators.max(9999.99),
      (control) =>
        control.value === null ||
        Math.abs(
          Number(control.value) * 100 - Math.round(Number(control.value) * 100),
        ) < 1e-7
          ? null
          : {precision: true},
    ]),
    bookType: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });
  protected categories: CatalogCategory[] = [];

  protected get categoryOptions() {
    return this.categories.map(category => ({value: category.documentId, label: category.type}));
  }

  protected book: CatalogBook | null = null;
  protected loading = true;
  protected loadError = '';
  protected mutationError = '';
  protected pending = false;
  protected saving = false;
  protected file: File | null = null;
  protected preview = '';
  protected removeExistingImage = false;
  private uploadedCoverId?: number;

  isSaving(): boolean {
    return this.saving;
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty || !!this.file || this.removeExistingImage;
  }

  protected get previewUrl(): string {
    return (
      this.preview ||
      (this.book && !this.removeExistingImage
        ? this.catalog.imageUrl(this.book)
        : 'assets/images/book-placeholder.svg')
    );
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
    this.load();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['documentId'] && !changes['documentId'].firstChange) {
      this.releasePreview();
      this.file = null;
      this.uploadedCoverId = undefined;
      this.removeExistingImage = false;
      this.book = null;
      this.form.reset();
      this.load();
    }
  }

  protected requestClose(): void {
    if (!this.pending) this.closed.emit();
  }

  protected load(): void {
    this.cancelLoad$.next();
    this.loading = true;
    this.loadError = '';
    forkJoin({
      categories: this.catalog.getCategories(),
      book: this.editing ? this.catalog.getBook(this.documentId) : of(null),
    })
      .pipe(takeUntil(this.cancelLoad$), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({categories, book}) => {
          this.categories = categories;
          this.book = book;
          this.loading = false;
          if (book)
            this.form.reset({
              title: book.title,
              description: book.description || '',
              price: Number(book.price),
              bookType: book.bookType?.documentId || '',
            });
        },
        error: (error) => {
          this.loading = false;
          this.loadError = apiErrorMessage(error);
          this.alerts.error('เปิดฟอร์มหนังสือไม่สำเร็จ', this.loadError);
        },
      });
  }

  protected chooseFile(event: Event): void {
    if (this.pending) return;
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (
      !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(
        file.type,
      ) ||
      file.size > 5 * 1024 * 1024
    ) {
      this.alerts.warning(
        'เลือกภาพปกอีกครั้ง',
        'รองรับ JPG, PNG, WebP หรือ GIF ขนาดไม่เกิน 5 MB',
      );
      input.value = '';
      return;
    }
    this.releasePreview();
    this.file = file;
    this.preview = URL.createObjectURL(file);
    this.uploadedCoverId = undefined;
    this.removeExistingImage = false;
    this.form.markAsDirty();
  }

  protected clearImage(): void {
    if (this.pending) return;
    this.releasePreview();
    this.file = null;
    this.uploadedCoverId = undefined;
    this.removeExistingImage = true;
    this.form.markAsDirty();
    if (this.coverInput) this.coverInput.nativeElement.value = '';
  }

  protected restoreImage(): void {
    if (this.pending) return;
    this.clearImage();
    this.removeExistingImage = false;
  }

  protected save(): void {
    if (this.pending) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.alerts.warning(
        'ตรวจสอบรายละเอียดอีกครั้ง',
        'กรุณากรอกชื่อหนังสือ หมวดหมู่ และราคาให้ถูกต้อง',
      );
      setTimeout(() =>
        document
          .querySelector<HTMLElement>('.book-editor .ng-invalid')
          ?.focus(),
      );
      return;
    }
    if (this.editing && !this.hasUnsavedChanges()) {
      this.alerts.show(
        'info',
        'รายละเอียดเป็นข้อมูลล่าสุดแล้ว',
        'ยังไม่มีการเปลี่ยนแปลงที่ต้องบันทึก',
      );
      return;
    }
    const values = this.form.getRawValue();
    const data: BookInput = {
      title: values.title.trim(),
      description: values.description.trim(),
      price: Number(values.price),
      bookType: values.bookType,
    };
    const category =
      this.categories.find((item) => item.documentId === data.bookType)?.type ||
      '';
    this.pending = true;
    this.mutationError = '';
    this.confirm
      .ask({
        title: this.editing ? 'บันทึกการแก้ไขหนังสือ?' : 'เพิ่มหนังสือเล่มนี้?',
        detail: `ชื่อหนังสือ: ${data.title}\nหมวด: ${category}\nราคา: ฿${data.price.toLocaleString('th-TH', {minimumFractionDigits: 2})}\n${this.file ? 'อัปโหลดภาพปกใหม่และบันทึกข้อมูล' : this.removeExistingImage ? 'เปลี่ยนเป็นภาพปกเริ่มต้น' : 'บันทึกรายละเอียดลงชั้นหนังสือ'}`,
        label: this.editing ? 'บันทึกการแก้ไข' : 'เพิ่มหนังสือ',
      })
      .pipe(
        switchMap((confirmed) => {
          if (!confirmed) return EMPTY;
          this.saving = true;
          const cover =
            this.file && !this.uploadedCoverId
              ? this.service.upload(this.file).pipe(
                tap((file) => (this.uploadedCoverId = file.id)),
                switchMap((file) => of(file.id)),
              )
              : of(this.uploadedCoverId);
          return cover.pipe(
            switchMap((coverId) => {
              const payload = {...data};
              if (coverId) payload.cover = coverId;
              else if (this.removeExistingImage) {
                payload.cover = null;
                payload.image = null;
              }
              return this.service.save(payload, this.documentId || undefined);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.pending = false;
          this.saving = false;
        }),
      )
      .subscribe({
        next: (book) => {
          this.form.markAsPristine();
          this.file = null;
          this.removeExistingImage = false;
          this.saving = false;
          this.alerts.success(
            this.editing ? 'แก้ไขหนังสือแล้ว' : 'เพิ่มหนังสือแล้ว',
            `“${data.title}” พร้อมให้นักอ่านค้นพบ`,
          );
          this.saved.emit(book);
        },
        error: (error) => {
          this.mutationError = apiErrorMessage(error);
          this.alerts.error(
            this.editing ? 'แก้ไขหนังสือไม่สำเร็จ' : 'เพิ่มหนังสือไม่สำเร็จ',
            this.mutationError,
          );
        },
      });
  }

  protected imageError(event: Event): void {
    const image = event.target as HTMLImageElement;
    if (!image.src.endsWith('book-placeholder.svg'))
      image.src = 'assets/images/book-placeholder.svg';
  }

  private releasePreview(): void {
    if (this.preview) URL.revokeObjectURL(this.preview);
    this.preview = '';
  }

  ngOnDestroy(): void {
    this.releasePreview();
  }
}
