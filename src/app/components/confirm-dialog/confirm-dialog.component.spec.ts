import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { ConfirmDialogComponent } from './confirm-dialog.component';
import { ConfirmService } from '../../services/confirm.service';
describe('Accessible confirmation dialog', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [ConfirmDialogComponent, RouterTestingModule],
    }),
  );
  it('opens a modal, focuses cancel, handles Escape cancellation and restores scrolling', fakeAsync(() => {
    const fixture = TestBed.createComponent(ConfirmDialogComponent);
    fixture.detectChanges();
    tick();
    const confirm = TestBed.inject(ConfirmService);
    const previous = document.body.style.overflow;
    let answer: boolean | undefined;
    confirm
      .ask({ title: 'ยืนยัน?', detail: 'ทดสอบ', danger: true })
      .subscribe((value) => (answer = value));
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
    const dialog: HTMLDialogElement =
      fixture.nativeElement.querySelector('dialog');
    expect(dialog.open).toBeTrue();
    expect(document.activeElement?.textContent?.trim()).toBe('ยกเลิก');
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    fixture.detectChanges();
    tick();
    expect(answer).toBeFalse();
    expect(dialog.open).toBeFalse();
    expect(document.body.style.overflow).toBe(previous);
    fixture.destroy();
  }));
});
