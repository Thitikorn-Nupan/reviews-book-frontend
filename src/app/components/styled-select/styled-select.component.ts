import {CommonModule} from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  ViewChild,
} from '@angular/core';

export interface SelectOption {
  value: string;
  label: string;
}

@Component({
  selector: 'rb-styled-select',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './styled-select.component.html',
  styleUrl: './styled-select.component.css',
})
export class StyledSelectComponent {
  private static nextId = 0;
  protected readonly id = `book-select-${StyledSelectComponent.nextId++}`;
  @Input() options: SelectOption[] = [];
  @Input() value = '';
  @Input() label = '';
  @Output() valueChange = new EventEmitter<string>();
  @ViewChild('trigger') private trigger?: ElementRef<HTMLButtonElement>;
  protected open = false;
  protected active = 0;

  constructor(private readonly element: ElementRef<HTMLElement>) {
  }

  protected trackOption(_index: number, option: SelectOption): string {
    return option.value;
  }

  protected get selectedLabel(): string {
    return (
      this.options.find((option) => option.value === this.value)?.label ||
      this.value ||
      'เลือกหมวดหนังสือ'
    );
  }

  public close(): void {
    this.open = false;
  }

  protected toggle(): void {
    this.open = !this.open;
    this.active = Math.max(
      0,
      this.options.findIndex((option) => option.value === this.value),
    );
    if (this.open) this.scrollActive();
  }

  protected choose(option: SelectOption): void {
    this.open = false;
    this.valueChange.emit(option.value);
    this.trigger?.nativeElement.focus();
  }

  protected keydown(event: KeyboardEvent): void {
    if (event.key === 'Tab' || event.key === 'Escape') {
      this.open = false;
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      if (!this.open) this.toggle();
      else if (event.key === 'ArrowDown')
        this.active = (this.active + 1) % this.options.length;
      else if (event.key === 'ArrowUp')
        this.active =
          (this.active - 1 + this.options.length) % this.options.length;
      if (event.key === 'Home') this.active = 0;
      if (event.key === 'End') this.active = this.options.length - 1;
      this.scrollActive();
    } else if ((event.key === 'Enter' || event.key === ' ') && this.open) {
      event.preventDefault();
      if (this.options[this.active]) this.choose(this.options[this.active]);
    }
  }

  private scrollActive(): void {
    // Keep the highlighted option visible without moving the page itself.
    const panel =
      this.element.nativeElement.querySelector<HTMLElement>('.select-options');
    const option = panel?.children[this.active] as HTMLElement | undefined;
    if (panel && option)
      panel.scrollTop = Math.max(0, option.offsetTop - panel.clientHeight / 2);
  }

  @HostListener('document:click', ['$event']) outside(event: MouseEvent): void {
    if (!this.element.nativeElement.contains(event.target as Node))
      this.open = false;
  }
}
