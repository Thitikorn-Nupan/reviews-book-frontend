import { Directive, ElementRef, Input, OnChanges, inject } from '@angular/core';

/** Scrolls a wide chart to its newest data, given as 0 (left) to 1 (right). */
@Directive({ selector: '[rbScrollFocus]', standalone: true })
export class ScrollFocusDirective implements OnChanges {
  @Input('rbScrollFocus') focus?: number;
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  ngOnChanges(): void {
    // The chart inside gets its width after this change detection pass.
    requestAnimationFrame(() => {
      const box = this.element.nativeElement;
      box.scrollLeft =
        this.focus === undefined
          ? 0
          : this.focus * box.scrollWidth - box.clientWidth / 2;
    });
  }
}
