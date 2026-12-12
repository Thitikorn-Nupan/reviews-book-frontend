import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { StyledSelectComponent } from './styled-select.component';
@Component({
  standalone: true,
  imports: [ReactiveFormsModule, StyledSelectComponent],
  template:
    '<rb-styled-select [options]="options" [formControl]="category" label="หมวดหนังสือ"></rb-styled-select>',
})
class HostComponent {
  category = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  options = [
    { value: 'drama', label: 'Drama' },
    { value: 'horror', label: 'Horror' },
  ];
}
describe('Styled dropdown options', () => {
  let fixture: ComponentFixture<HostComponent>;
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });
  afterEach(() => fixture.destroy());
  const trigger = () =>
    fixture.nativeElement.querySelector('[role=combobox]') as HTMLButtonElement;
  it('styles the expanded list and writes the selected category into the form', () => {
    trigger().click();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('.select-popover.is-open'),
    ).not.toBeNull();
    (
      fixture.nativeElement.querySelectorAll(
        '[role=option]',
      )[1] as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.category.value).toBe('horror');
    expect(fixture.componentInstance.category.dirty).toBeTrue();
    expect(fixture.componentInstance.category.touched).toBeTrue();
    expect(trigger().textContent).toContain('Horror');
    expect(
      fixture.nativeElement.querySelector('[aria-selected=true]').textContent,
    ).toContain('Horror');
  });
  it('supports keyboard choice and Escape without changing the previous selection', () => {
    trigger().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
    );
    fixture.detectChanges();
    trigger().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
    );
    trigger().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    fixture.detectChanges();
    expect(fixture.componentInstance.category.value).toBe('horror');
    trigger().click();
    fixture.detectChanges();
    trigger().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Home', bubbles: true }),
    );
    trigger().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    fixture.detectChanges();
    expect(fixture.componentInstance.category.value).toBe('horror');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });
  it('reflects programmatic values and disables interaction with a disabled form control', () => {
    fixture.componentInstance.category.setValue('drama');
    fixture.detectChanges();
    expect(trigger().textContent).toContain('Drama');
    fixture.componentInstance.category.disable();
    fixture.detectChanges();
    expect(trigger().disabled).toBeTrue();
    trigger().click();
    fixture.detectChanges();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });
});
