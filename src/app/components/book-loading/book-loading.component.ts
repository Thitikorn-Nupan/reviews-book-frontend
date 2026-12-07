import {Component, Input} from '@angular/core';

@Component({
  selector: 'rb-book-loading',
  standalone: true,
  template: `
    <div class="loading-message" role="status" aria-live="polite">
      <div class="loading-book" aria-hidden="true"><i></i><i></i><i></i></div>
      <strong>กำลังเปิดชั้นหนังสือ{{ page ? 'หน้า ' + page : '' }}</strong>
      <span>รอสักครู่ เล่มถัดไปกำลังมา…</span>
    </div>`,
  styleUrl: './book-loading.component.css',
})
export class BookLoadingComponent {
  @Input() page: number | null = null;
}
