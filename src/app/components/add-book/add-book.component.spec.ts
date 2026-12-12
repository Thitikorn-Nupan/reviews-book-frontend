import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { AddBookComponent } from './add-book.component';
import { CatalogService } from '../../services/catalog.service';
import { ConfirmService } from '../../services/confirm.service';
import { AlertService } from '../../services/alert.service';

describe('Book editor request flow', () => {
  let fixture: ComponentFixture<AddBookComponent>;
  let http: HttpTestingController;
  let confirm: ConfirmService;
  let alerts: AlertService;
  let router: Router;
  let saved: jasmine.Spy;
  const category = { id: 1, documentId: 'category-1', type: 'Drama' };
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddBookComponent, RouterTestingModule, HttpClientTestingModule],
      providers: [
        {
          provide: CatalogService,
          useValue: {
            getCategories: () => of([category]),
            imageUrl: () => 'assets/images/book-placeholder.svg',
          },
        },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    confirm = TestBed.inject(ConfirmService);
    alerts = TestBed.inject(AlertService);
    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
    fixture = TestBed.createComponent(AddBookComponent);
    saved = spyOn(fixture.componentInstance.saved, 'emit');
    fixture.detectChanges();
  });
  afterEach(() => {
    http.verify();
    fixture.destroy();
  });
  const input = (selector: string, value: string, event = 'input') => {
    const element = fixture.nativeElement.querySelector(selector);
    element.value = value;
    element.dispatchEvent(new Event(event, { bubbles: true }));
    fixture.detectChanges();
  };
  const fill = () => {
    input('#book-title', 'หนังสือทดสอบ');
    input('#book-price', '249.50');
    const select = fixture.nativeElement.querySelector('#book-category');
    select.querySelector('.select-trigger').click(); fixture.detectChanges();
    select.querySelector('[role=option]').click(); fixture.detectChanges();
  };
  const submit = () => {
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
  };
  it('validates fields before opening confirmation or issuing a request', () => {
    submit();
    expect(confirm.current()).toBeNull();
    expect(alerts.alerts()[0].status).toBe('warning');
    http.expectNone((request) =>
      ['POST', 'PUT', 'DELETE'].includes(request.method),
    );
  });
  it('does not create or upload anything before confirmation, and keeps data on cancel', () => {
    fill();
    submit();
    expect(confirm.current()?.title).toContain('เพิ่มหนังสือ');
    http.expectNone((request) =>
      ['POST', 'PUT', 'DELETE'].includes(request.method),
    );
    confirm.close(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#book-title').value).toBe(
      'หนังสือทดสอบ',
    );
    http.expectNone((request) =>
      ['POST', 'PUT', 'DELETE'].includes(request.method),
    );
  });
  it('creates a book after confirmation with a numeric price and a Strapi category id', () => {
    fill();
    submit();
    confirm.close(true);
    const request = http.expectOne('/api/books');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      data: {
        title: 'หนังสือทดสอบ',
        description: '',
        price: 249.5,
        bookType: category.documentId,
      },
    });
    request.flush({ data: { documentId: 'new-book' } });
    expect(
      alerts.alerts().some((item) => item.status === 'success'),
    ).toBeTrue();
    expect(saved).toHaveBeenCalledWith(
      jasmine.objectContaining({ documentId: 'new-book' }),
    );
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });
  it('preserves fields and allows retry after a failed save', () => {
    fill();
    submit();
    confirm.close(true);
    http
      .expectOne('/api/books')
      .flush({}, { status: 500, statusText: 'Server error' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#book-title').value).toBe(
      'หนังสือทดสอบ',
    );
    expect(
      fixture.nativeElement.querySelector('button[type=submit]').disabled,
    ).toBeFalse();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(alerts.alerts().some((item) => item.status === 'error')).toBeTrue();
  });
  it('reuses a successfully uploaded cover when retrying a failed book save', () => {
    fill();
    const element = fixture.nativeElement.querySelector('#book-cover-file');
    const file = new File(['image bytes'], 'cover.png', { type: 'image/png' });
    Object.defineProperty(element, 'files', { value: [file] });
    element.dispatchEvent(new Event('change', { bubbles: true }));
    submit();
    http.expectNone('/api/upload');
    confirm.close(true);
    const upload = http.expectOne('/api/upload');
    const sentFile = (upload.request.body as FormData).get('files') as File;
    expect(sentFile.name).toBe(file.name);
    expect(sentFile.size).toBe(file.size);
    expect(sentFile.type).toBe('image/png');
    upload.flush([{ id: 73, url: '/uploads/cover.png', mime: 'image/png' }]);
    const first = http.expectOne('/api/books');
    expect(first.request.body.data.cover).toBe(73);
    first.flush({}, { status: 500, statusText: 'Server error' });
    fixture.detectChanges();
    submit();
    confirm.close(true);
    http.expectNone('/api/upload');
    const retry = http.expectOne('/api/books');
    expect(retry.request.body.data.cover).toBe(73);
    retry.flush({ data: { documentId: 'new-book' } });
  });
  it('rejects unsupported covers without sending them to the API', () => {
    const element = fixture.nativeElement.querySelector('#book-cover-file');
    Object.defineProperty(element, 'files', {
      value: [new File(['x'], 'script.svg', { type: 'image/svg+xml' })],
    });
    element.dispatchEvent(new Event('change', { bubbles: true }));
    expect(alerts.alerts()[0].status).toBe('warning');
    http.expectNone('/api/upload');
  });
});
