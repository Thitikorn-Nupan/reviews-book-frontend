import {
  Component,
  DestroyRef,
  EventEmitter,
  OnInit,
  Output,
  ViewChild,
  inject,
} from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import {
  CatalogCategory,
  CatalogService,
} from '../../../services/catalog.service';
import {
  SelectOption,
  StyledSelectComponent,
} from '../../styled-select/styled-select.component';

@Component({
  selector: 'menubar-categories',
  templateUrl: './menubar-categories.component.html',
  styleUrl: './menubar-categories.component.css',
})
export class MenubarCategoriesComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private bookTypes: CatalogCategory[] = [];
  @ViewChild(StyledSelectComponent) private select?: StyledSelectComponent;
  @Output() categorySelected = new EventEmitter<void>();
  protected options: SelectOption[] = [{ value: '', label: 'หนังสือทั้งหมด' }];
  protected category = '';
  protected loading = true;
  protected failed = false;

  constructor(
    private readonly catalog: CatalogService,
    private readonly router: Router,
  ) {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.syncCategory();
        this.select?.close();
      });
  }

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading = true;
    this.failed = false;
    this.catalog
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (categories) => {
          this.bookTypes = categories;
          this.options = [
            { value: '', label: 'หนังสือทั้งหมด' },
            ...categories.map((item) => ({
              value: item.documentId,
              label: item.type,
            })),
          ];
          this.loading = false;
          this.syncCategory();
        },
        error: () => {
          this.loading = false;
          this.failed = true;
        },
      });
  }

  private syncCategory(): void {
    const params = this.router.parseUrl(this.router.url).queryParamMap;
    const requested = params.get('category') || params.get('btid') || '';
    this.category =
      this.bookTypes.find(
        (item) =>
          item.documentId === requested || String(item.id) === requested,
      )?.documentId || '';
  }

  protected choose(category: string): void {
    this.categorySelected.emit();
    void this.router.navigate(['/books'], {
      queryParams: { category: category || null },
    });
  }
}
