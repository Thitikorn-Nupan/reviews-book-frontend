import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, timeout } from 'rxjs';
import { environment } from '../../environments/environment';
import { CatalogBook } from './catalog.service';
export interface BookInput {
  title: string;
  description: string;
  price: number;
  bookType: string;
  cover?: number | null;
  image?: string | null;
}
export interface UploadedCover {
  id: number;
  url: string;
  mime: string;
}
@Injectable({ providedIn: 'root' })
export class BookManagementService {
  constructor(private readonly http: HttpClient) {}
  save(data: BookInput, documentId?: string): Observable<CatalogBook> {
    const request = documentId
      ? this.http.put<{ data: CatalogBook }>(
          `${environment.baseUrl}/books/${encodeURIComponent(documentId)}`,
          { data },
        )
      : this.http.post<{ data: CatalogBook }>(`${environment.baseUrl}/books`, {
          data,
        });
    return request.pipe(
      timeout(20000),
      map((response) => response.data),
    );
  }
  delete(documentId: string): Observable<void> {
    return this.http
      .delete<void>(
        `${environment.baseUrl}/books/${encodeURIComponent(documentId)}`,
      )
      .pipe(timeout(20000));
  }
  upload(file: File): Observable<UploadedCover> {
    const data = new FormData();
    data.append('files', file, file.name);
    return this.http
      .post<UploadedCover[]>(`${environment.baseUrl}/upload`, data)
      .pipe(
        timeout(30000),
        map((files) => {
          if (!files[0]?.id) throw new Error('Upload did not return a file');
          return files[0];
        }),
      );
  }
}
