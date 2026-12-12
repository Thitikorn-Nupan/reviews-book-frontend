import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
@Injectable({ providedIn: 'root' })
export class BookWorkspaceService {
  private readonly createRequest = new Subject<void>();
  readonly createRequests = this.createRequest.asObservable();
  create(): void {
    this.createRequest.next();
  }
}
