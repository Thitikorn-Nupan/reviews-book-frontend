import { CommonModule } from '@angular/common';
import { Component, HostListener, inject } from '@angular/core';
import { AlertService, AlertStatus } from '../../services/alert.service';
@Component({
  selector: 'rb-alert',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './alert.component.html',
  styleUrl: './alert.component.css',
})
export class AlertComponent {
  readonly alerts = inject(AlertService);
  readonly icons: Record<AlertStatus, string> = {
    success: '✓',
    error: '!',
    warning: '!',
    info: 'i',
  };
  @HostListener('document:pointerdown')
  @HostListener('document:keydown')
  unlockSound(): void {
    this.alerts.unlockSound();
  }
}
