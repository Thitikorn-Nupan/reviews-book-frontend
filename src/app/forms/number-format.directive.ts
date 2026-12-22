import { Directive, ElementRef, HostListener, Input, forwardRef, inject, numberAttribute } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { formatFixed, formatTyped, parseFormatted } from './input-rules';

/** Shows 10,000.00 in a text input while the form control keeps the number 10000. */
@Directive({
  selector: 'input[rbNumberFormat]',
  standalone: true,
  host: { inputmode: 'decimal', autocomplete: 'off' },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NumberFormatDirective),
      multi: true,
    },
  ],
})
export class NumberFormatDirective implements ControlValueAccessor {
  @Input() decimals = 2;
  /** Values outside this range cannot be entered. */
  @Input({ transform: numberAttribute }) min = 0;
  @Input({ transform: numberAttribute }) max = Infinity;
  private readonly input: HTMLInputElement = inject(ElementRef).nativeElement;
  private onChange: (value: number | null) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: number | null): void {
    this.input.value =
      value === null || value === undefined
        ? ''
        : formatFixed(Number(value), this.decimals);
  }
  registerOnChange(callback: (value: number | null) => void): void {
    this.onChange = callback;
  }
  registerOnTouched(callback: () => void): void {
    this.onTouched = callback;
  }
  setDisabledState(disabled: boolean): void {
    this.input.disabled = disabled;
  }

  @HostListener('input', ['$event']) onInput(event: Event): void {
    const typed = this.input.value;
    let value = formatTyped(typed, this.decimals);
    if ((parseFormatted(value) ?? 0) > this.max)
      value = formatTyped(String(this.max), this.decimals);
    if (value !== typed) {
      // Keep the caret after the same digit even when commas move.
      const before = formatTyped(
        typed.slice(0, this.input.selectionStart ?? typed.length),
        this.decimals,
      ).replace(/,/g, '').length;
      let caret = 0;
      for (let seen = 0; caret < value.length && seen < before; caret++)
        if (value[caret] !== ',') seen++;
      if (
        (event as InputEvent).inputType === 'deleteContentForward' &&
        value[caret] === ','
      )
        caret++;
      this.input.value = value;
      this.input.setSelectionRange(caret, caret);
    }
    this.onChange(parseFormatted(value));
  }
  @HostListener('blur') onBlur(): void {
    const value = parseFormatted(this.input.value);
    if (value !== null && value < this.min) this.onChange(this.min);
    this.writeValue(value === null ? null : Math.max(value, this.min));
    this.onTouched();
  }
  @HostListener('keydown.enter', ['$event']) onEnter(event: Event): void {
    event.preventDefault();
  }
}
