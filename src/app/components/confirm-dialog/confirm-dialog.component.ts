import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  effect,
  inject,
} from '@angular/core';
import { ConfirmService } from '../../services/confirm.service';
@Component({
  selector: 'rb-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.css',
})
export class ConfirmDialogComponent implements OnDestroy {
  readonly confirm = inject(ConfirmService);
  @ViewChild('dialog', { static: true })
  private dialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('cancelButton')
  private cancelButton?: ElementRef<HTMLButtonElement>;
  private previousOverflow = '';
  private locked = false;
  constructor() {
    effect(() => {
      const options = this.confirm.current();
      queueMicrotask(() => {
        if (!this.dialog || this.confirm.current() !== options) return;
        const dialog = this.dialog.nativeElement;
        if (options) {
          if (!dialog.open) {
            this.previousOverflow = document.body.style.overflow;
            this.locked = true;
            document.body.style.overflow = 'hidden';
            dialog.showModal();
          }
          this.cancelButton?.nativeElement.focus();
        } else {
          dialog.close();
          this.unlockScroll();
        }
      });
    });
  }
  private unlockScroll(): void {
    if (this.locked) {
      document.body.style.overflow = this.previousOverflow;
      this.locked = false;
    }
  }
  ngOnDestroy(): void {
    this.confirm.close(false);
    this.unlockScroll();
  }
}
