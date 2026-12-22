import { CommonModule } from '@angular/common';
import { NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { MenubarComponent } from './menubar.component';
import {
  UserRegisterService,
  AuthUser,
} from '../../services/user-register.service';
import { ThemeService } from '../../services/theme.service';
describe('Role menus on the menubar', () => {
  const user = signal<AuthUser | null>(null);
  beforeEach(async () => {
    user.set(null);
    await TestBed.configureTestingModule({
      imports: [CommonModule, RouterTestingModule],
      declarations: [MenubarComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: UserRegisterService, useValue: { user } },
        {
          provide: ThemeService,
          useValue: { dark: signal(false), toggle: () => {} },
        },
      ],
    }).compileComponents();
  });
  const labels = () => {
    const fixture = TestBed.createComponent(MenubarComponent);
    fixture.detectChanges();
    const result = Array.from(
      fixture.nativeElement.querySelectorAll(
        '.navigation .library-link',
      ) as NodeListOf<HTMLElement>,
    ).map((element) => element.textContent?.trim());
    fixture.destroy();
    return result;
  };
  it('shows only the catalog to visitors', () =>
    expect(labels()).toEqual(['ชั้นหนังสือ']));
  it('places member history directly after the catalog', () => {
    user.set({
      id: 1,
      username: 'reader',
      email: 'reader@example.test',
      role: { type: 'authenticated', name: 'User' },
    });
    expect(labels()).toEqual(['ชั้นหนังสือ', 'ประวัติรีวิว']);
  });
  it('places every admin feature directly on the menubar', () => {
    user.set({
      id: 2,
      username: 'admin',
      email: 'admin@example.test',
      role: { type: 'admin', name: 'Admin' },
    });
    expect(labels()).toEqual([
      'ชั้นหนังสือ',
      'ประวัติรีวิว',
      'จัดการรีวิว',
      'จัดการหนังสือ',
      'เพิ่มหนังสือ',
      'สถิติรีวิว',
    ]);
  });
});
