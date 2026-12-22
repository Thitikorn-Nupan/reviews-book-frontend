import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  ViewChild,
  forwardRef,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}
@Component({
  selector: 'rb-styled-select',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './styled-select.component.html',
  styleUrl: './styled-select.component.css',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => StyledSelectComponent),
      multi: true,
    },
  ],
})
export class StyledSelectComponent implements ControlValueAccessor, OnChanges {
  private static nextId = 0;
  protected readonly id = `book-select-${StyledSelectComponent.nextId++}`;
  @Input() options: SelectOption[] = [];
  @Input() value = '';
  @Input() label = '';
  @Input() placeholder = 'เลือกหมวดหนังสือ';
  @Input() disabled = false;
  @Input() invalid = false;
  @Input() describedBy = '';
  /** Text shown before the selected value, for menus without a visible label. */
  @Input() prefix = '';
  /** Borderless trigger that blends into a navigation bar. */
  @Input() plain = false;
  @Output() valueChange = new EventEmitter<string>();
  @ViewChild('trigger') private trigger?: ElementRef<HTMLButtonElement>;
  protected open = false;
  protected active = 0;
  private formDisabled = false;
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};
  constructor(private readonly element: ElementRef<HTMLElement>) {}
  protected get isDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }
  protected get selectedLabel(): string {
    return (
      this.options.find((option) => option.value === this.value)?.label ||
      this.placeholder
    );
  }
  protected trackOption(_index: number, option: SelectOption): string {
    return option.value;
  }
  writeValue(value: string | null): void {
    this.value = value ?? '';
  }
  registerOnChange(callback: (value: string) => void): void {
    this.onChange = callback;
  }
  registerOnTouched(callback: () => void): void {
    this.onTouched = callback;
  }
  setDisabledState(disabled: boolean): void {
    this.formDisabled = disabled;
    if (disabled) this.close();
  }
  ngOnChanges(): void {
    if (this.isDisabled) this.close();
    this.active = Math.max(0, Math.min(this.active, this.options.length - 1));
  }
  public close(): void {
    if (this.open) this.onTouched();
    this.open = false;
  }
  protected toggle(): void {
    if (this.isDisabled || !this.options.length) return;
    if (this.open) {
      this.close();
      return;
    }
    this.open = true;
    const selected = this.options.findIndex(
      (option) => option.value === this.value && !option.disabled,
    );
    this.active =
      selected >= 0
        ? selected
        : Math.max(
            0,
            this.options.findIndex((option) => !option.disabled),
          );
    this.scrollActive();
  }
  protected choose(option: SelectOption): void {
    if (this.isDisabled || option.disabled) return;
    this.value = option.value;
    this.onChange(option.value);
    this.onTouched();
    this.open = false;
    this.valueChange.emit(option.value);
    this.trigger?.nativeElement.focus();
  }
  protected keydown(event: KeyboardEvent): void {
    if (this.isDisabled) return;
    if (event.key === 'Tab') {
      this.close();
      return;
    }
    if (event.key === 'Escape') {
      if (this.open) {
        event.preventDefault();
        event.stopPropagation();
        this.close();
      }
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      if (!this.options.length) return;
      if (!this.open) this.toggle();
      else if (event.key === 'ArrowDown' || event.key === 'ArrowUp')
        this.move(event.key === 'ArrowDown' ? 1 : -1);
      if (event.key === 'Home') {
        this.active = 0;
        if (this.options[0]?.disabled) this.move(1);
      }
      if (event.key === 'End') {
        this.active = this.options.length - 1;
        if (this.options[this.active]?.disabled) this.move(-1);
      }
      this.scrollActive();
    } else if ((event.key === 'Enter' || event.key === ' ') && this.open) {
      event.preventDefault();
      if (this.options[this.active]) this.choose(this.options[this.active]);
    }
  }
  private move(direction: number): void {
    for (let count = 0; count < this.options.length; count++) {
      this.active =
        (this.active + direction + this.options.length) % this.options.length;
      if (!this.options[this.active].disabled) break;
    }
  }
  private scrollActive(): void {
    const panel =
      this.element.nativeElement.querySelector<HTMLElement>('.select-options');
    const option = panel?.children[this.active] as HTMLElement | undefined;
    if (panel && option)
      panel.scrollTop = Math.max(0, option.offsetTop - panel.clientHeight / 2);
  }
  @HostListener('focusout', ['$event']) blur(event: FocusEvent): void {
    if (!this.element.nativeElement.contains(event.relatedTarget as Node)) {
      this.onTouched();
      this.close();
    }
  }
  @HostListener('document:click', ['$event']) outside(event: MouseEvent): void {
    if (!this.element.nativeElement.contains(event.target as Node))
      this.close();
  }
}
