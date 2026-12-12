import { Injectable, signal } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { Observable, Subject, take } from 'rxjs';
export interface Confirmation {
  title: string;
  detail: string;
  label?: string;
  danger?: boolean;
}
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly current = signal<Confirmation | null>(null);
  private answer?: Subject<boolean>;
  constructor(router: Router) {
    router.events.subscribe((event) => {
      if (event instanceof NavigationStart) this.close(false);
    });
  }
  ask(options: Confirmation): Observable<boolean> {
    this.close(false);
    this.answer = new Subject<boolean>();
    this.current.set(options);
    return this.answer.asObservable().pipe(take(1));
  }
  close(confirmed: boolean): void {
    const answer = this.answer;
    this.answer = undefined;
    this.current.set(null);
    answer?.next(confirmed);
    answer?.complete();
  }
}
