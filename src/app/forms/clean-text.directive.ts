import { Directive, ElementRef, HostListener, Input, inject, signal } from '@angular/core';
import { NgControl } from '@angular/forms';
import {
  AccountField,
  cleanAccount,
  cleanMultiline,
  cleanText,
  hasRefusedCharacters,
  hasSpecialCharacters,
} from './input-rules';

/** Keeps meaningless spaces, line breaks and special characters out while typing or pasting. */
@Directive({
  selector: 'input[rbCleanText], textarea[rbCleanText]',
  standalone: true,
  exportAs: 'rbCleanText',
})
export class CleanTextDirective {
  /** Account fields have their own allowed characters; empty means ordinary text. */
  @Input('rbCleanText') field: AccountField | '' = '';
  /** Search boxes submit with Enter; other text fields ignore it. */
  @Input() enterSubmits = false;
  /** True right after special characters were removed, so the page can say why. */
  readonly blocked = signal(false);
  private readonly element: HTMLInputElement | HTMLTextAreaElement =
    inject(ElementRef).nativeElement;
  private readonly ngControl = inject(NgControl);
  private readonly multiline = this.element.tagName === 'TEXTAREA';

  @HostListener('input', ['$event']) onInput(event: Event): void {
    // Let on-screen keyboards finish composing a word first.
    if ((event as InputEvent).isComposing) return;
    this.clean();
  }
  @HostListener('compositionend') clean(): void {
    const { value } = this.element;
    const field = this.field;
    this.blocked.set(
      field
        ? hasRefusedCharacters(value, field)
        : !this.multiline && hasSpecialCharacters(value),
    );
    const clean = field
      ? (text: string) => cleanAccount(text, field)
      : this.multiline
        ? cleanMultiline
        : cleanText;
    const caret = clean(
      value.slice(0, this.element.selectionStart ?? value.length),
    ).length;
    this.write(clean(value), caret);
  }
  @HostListener('blur') onBlur(): void {
    this.blocked.set(false);
    // A password must stay exactly as shown while typing.
    if (this.field !== 'password') this.write(this.element.value.trimEnd());
  }
  @HostListener('keydown.enter', ['$event']) onEnter(event: Event): void {
    if (!this.multiline && !this.enterSubmits) event.preventDefault();
  }
  private write(value: string, caret?: number): void {
    if (value === this.element.value) return;
    this.element.value = value;
    if (caret !== undefined) this.element.setSelectionRange(caret, caret);
    this.ngControl.control?.setValue(value, { emitModelToViewChange: false });
  }
}
