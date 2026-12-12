import { Injectable, OnDestroy, signal } from '@angular/core';
export type AlertStatus = 'success' | 'error' | 'warning' | 'info';
export interface AppAlert {
  id: number;
  title: string;
  detail: string;
  status: AlertStatus;
}
@Injectable({ providedIn: 'root' })
export class AlertService implements OnDestroy {
  readonly alerts = signal<AppAlert[]>([]);
  readonly soundEnabled = signal(this.savedSound());
  private nextId = 0;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
  private audio?: AudioContext;
  private savedSound(): boolean {
    try {
      return localStorage.getItem('review-books-sound') !== 'off';
    } catch {
      return true;
    }
  }
  show(status: AlertStatus, title: string, detail = ''): void {
    const id = ++this.nextId;
    if (this.alerts().length >= 3) this.dismiss(this.alerts()[0].id);
    this.alerts.update((items) => [...items, { id, title, detail, status }]);
    this.resume(id, status === 'error' ? 9000 : 6000);
    this.play(status);
  }
  success(title: string, detail = ''): void {
    this.show('success', title, detail);
  }
  error(title: string, detail = ''): void {
    this.show('error', title, detail);
  }
  warning(title: string, detail = ''): void {
    this.show('warning', title, detail);
  }
  pause(id: number): void {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
  }
  resume(id: number, duration = 6000): void {
    this.pause(id);
    this.timers.set(
      id,
      setTimeout(() => this.dismiss(id), duration),
    );
  }
  dismiss(id: number): void {
    this.pause(id);
    this.alerts.update((items) => items.filter((item) => item.id !== id));
  }
  unlockSound(): void {
    if (!this.soundEnabled()) return;
    try {
      this.audio ??= new AudioContext();
      if (this.audio.state === 'suspended')
        void this.audio.resume().catch(() => {});
    } catch {
      /* Visual feedback remains available without audio support. */
    }
  }
  toggleSound(): void {
    this.soundEnabled.update((value) => !value);
    try {
      localStorage.setItem(
        'review-books-sound',
        this.soundEnabled() ? 'on' : 'off',
      );
    } catch {}
    if (this.soundEnabled()) this.unlockSound();
  }
  private play(status: AlertStatus): void {
    const context = this.audio;
    if (!this.soundEnabled() || context?.state !== 'running') return;
    const tones: Record<AlertStatus, number[]> = {
      success: [660, 880],
      error: [330, 220],
      warning: [440, 440],
      info: [520, 660],
    };
    try {
      tones[status].forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = context.currentTime + index * 0.14;
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.055, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.13);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.onended = () => {
          oscillator.disconnect();
          gain.disconnect();
        };
        oscillator.start(start);
        oscillator.stop(start + 0.14);
      });
    } catch {
      /* Notification audio must never interrupt a request. */
    }
  }
  ngOnDestroy(): void {
    for (const id of this.timers.keys()) this.pause(id);
    if (this.audio) void this.audio.close().catch(() => {});
  }
}
