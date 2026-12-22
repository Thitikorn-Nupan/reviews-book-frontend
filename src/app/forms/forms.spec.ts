import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CleanTextDirective } from './clean-text.directive';
import { NumberFormatDirective } from './number-format.directive';
import { cleanAccount, emailFormat, identifierFormat, noThai } from './input-rules';
import { cleanMultiline, cleanText, formatTyped, noSpecialCharacters, notBlank } from './input-rules';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, CleanTextDirective, NumberFormatDirective],
  template: `<input id="text" rbCleanText #t="rbCleanText" [formControl]="text" />
    <textarea rbCleanText [formControl]="area"></textarea>
    <input id="search" rbCleanText [enterSubmits]="true" [formControl]="search" />
    <input id="price" rbNumberFormat [formControl]="price" />
    <input id="rating" rbNumberFormat [decimals]="1" min="0" max="5" [formControl]="rating" />
    <input id="email" rbCleanText="email" #e="rbCleanText" [enterSubmits]="email.valid" [formControl]="email" />
    <input id="password" type="password" rbCleanText="password" #p="rbCleanText" [formControl]="password" />
    @if (e.blocked() || p.blocked()) { <p>refused</p> }
    @if (t.blocked()) { <p>blocked</p> }`,
})
class HostComponent {
  text = new FormControl('');
  area = new FormControl('');
  search = new FormControl('');
  email = new FormControl('', emailFormat);
  password = new FormControl('');
  price = new FormControl<number | null>(null);
  rating = new FormControl<number | null>(null);
}

describe('Form input rules', () => {
  it('cleans single-line text but keeps Thai and real title punctuation', () => {
    expect(cleanText('   ')).toBe('');
    expect(cleanText('  น้ำ   ใจ\n\nดี ๆ ')).toBe('น้ำ ใจ ดี ๆ ');
    expect(cleanText('My Sister’s @#$%<b> Keeper: H.P.')).toBe('My Sister’s b Keeper: H.P.');
  });
  it('allows paragraphs but not runs of spaces or line breaks', () => {
    expect(cleanMultiline('\n\n  \n')).toBe('');
    expect(cleanMultiline('ดี   มาก!\n\n\n\nอ่านอีก \n จบ')).toBe('ดี มาก!\n\nอ่านอีก\nจบ');
  });
  it('groups thousands and limits decimals', () => {
    expect(formatTyped('10000', 2)).toBe('10,000');
    expect(formatTyped('1234567.891', 2)).toBe('1,234,567.89');
    expect(formatTyped('12.', 2)).toBe('12.');
    expect(formatTyped('.5', 2)).toBe('0.5');
    expect(formatTyped('๑๒๓๔', 2)).toBe('1,234');
    expect(formatTyped('abc-', 2)).toBe('');
  });
  it('rejects blank, invisible and special values', () => {
    expect(notBlank(new FormControl(' \n\u200b'))).toEqual({ blank: true });
    expect(notBlank(new FormControl('😀'))).toBeNull();
    expect(noSpecialCharacters(new FormControl('a@b'))).toEqual({ special: true });
  });
});

describe('Account input rules', () => {
  const check = (rule: typeof emailFormat, value: string) => rule(new FormControl(value));
  it('accepts correctly formed addresses from any provider', () => {
    for (const value of ['a@gmail.com', 'first.last+tag@hotmail.com', 'a_b@outlook.co.th', 'a@hotmail.fr', 'a@yahoo.co.uk', 'a@live.com', 'student@mail.kmutt.ac.th', 'me@company.io'])
      expect(check(emailFormat, value)).withContext(value).toBeNull();
  });
  it('rejects malformed and Thai addresses', () => {
    for (const value of ['a', 'a@', '@gmail.com', 'a@gmail', 'a..b@gmail.com', '.a@gmail.com', 'a.@gmail.com', 'a@@gmail.com', 'a b@gmail.com', 'ก@gmail.com', 'a@เมล.com', 'a@-x.com'])
      expect(check(emailFormat, value)).withContext(value).toEqual({ email: true });
  });
  it('catches wrong endings of well-known providers', () => {
    for (const value of ['a@gmail.con', 'a@gmail.co', 'a@gmail.co.th', 'a@hotmail.co', 'a@outlook.cm', 'a@icloud.net'])
      expect(check(emailFormat, value)?.['provider']).withContext(value).toBeTruthy();
  });
  it('lets people log in with a username or an email', () => {
    expect(check(identifierFormat, 'สมชาย')).toBeNull();
    expect(check(identifierFormat, 'reader_1')).toBeNull();
    expect(check(identifierFormat, 'a@gmail.com')).toBeNull();
    expect(check(identifierFormat, 'ก@gmail.com')).toEqual({ email: true });
  });
  it('allows everything except Thai in passwords', () => {
    expect(cleanAccount('  P@ss <w0rd>! é😀', 'password')).toBe('P@ss <w0rd>! é😀');
    expect(cleanAccount('abcกขค๑   1', 'password')).toBe('abc 1');
    expect(check(noThai, 'abcก')).toEqual({ thai: true });
    expect(cleanAccount(' a b@gmail.comก ', 'email')).toBe('ab@gmail.com');
    expect(cleanAccount(' สม ชาย@#', 'username')).toBe('สมชาย');
  });
});

describe('Form input directives', () => {
  const setup = () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const get = (selector: string): HTMLInputElement =>
      fixture.nativeElement.querySelector(selector);
    const type = (selector: string, value: string, caret = value.length, inputType = 'insertText') => {
      const element = get(selector);
      element.value = value;
      element.setSelectionRange(caret, caret);
      element.dispatchEvent(new InputEvent('input', { bubbles: true, inputType }));
      fixture.detectChanges();
      return element;
    };
    return { fixture, host: fixture.componentInstance, get, type };
  };
  const enter = (element: HTMLElement) => {
    const event = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    element.dispatchEvent(event);
    return event.defaultPrevented;
  };
  it('syncs the cleaned text with the control and explains removed characters', () => {
    const { fixture, host, type } = setup();
    const element = type('#text', '  Dune@ ');
    expect(element.value).toBe('Dune ');
    expect(host.text.value).toBe('Dune ');
    expect(fixture.nativeElement.textContent).toContain('blocked');
    element.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(host.text.value).toBe('Dune');
    expect(fixture.nativeElement.textContent).not.toContain('blocked');
  });
  it('refuses Thai in email and password and says so', () => {
    const { fixture, host, get, type } = setup();
    type('#password', 'passก');
    expect(host.password.value).toBe('pass');
    expect(fixture.nativeElement.textContent).toContain('refused');
    type('#password', 'pass ');
    get('#password').dispatchEvent(new Event('blur'));
    expect(host.password.value).toBe('pass ');
    type('#email', 'me@gmail');
    expect(enter(get('#email'))).toBeTrue();
    type('#email', 'me@gmail.com');
    expect(enter(get('#email'))).toBeFalse();
  });
  it('keeps the caret in place when an extra space is removed', () => {
    const { type } = setup();
    expect(type('#text', 'ab  cd', 4).selectionStart).toBe(3);
  });
  it('ignores Enter in fields, but not in search boxes or textareas', () => {
    const { get } = setup();
    expect(enter(get('#text'))).toBeTrue();
    expect(enter(get('#price'))).toBeTrue();
    expect(enter(get('#search'))).toBeFalse();
    expect(enter(get('textarea'))).toBeFalse();
  });
  it('shows formatted numbers and stores plain ones', () => {
    const { host, type } = setup();
    const element = type('#price', '10000');
    expect(element.value).toBe('10,000');
    element.dispatchEvent(new Event('blur'));
    expect(element.value).toBe('10,000.00');
    expect(host.price.value).toBe(10000);
    host.price.reset(1234.5);
    expect(element.value).toBe('1,234.50');
    expect(host.price.dirty).toBeFalse();
    expect(type('#price', '').value).toBe('');
    expect(host.price.value).toBeNull();
    expect(type('#rating', '4.55').value).toBe('4.5');
  });
  it('never lets a rating leave the 0–5 range', () => {
    const { host, type } = setup();
    for (const [typed, shown, value] of [
      ['7', '5', 5], ['5.1', '5', 5], ['45', '5', 5], ['-3', '3', 3], ['0', '0', 0], ['4.9', '4.9', 4.9],
    ] as const) {
      expect(type('#rating', typed).value).toBe(shown);
      expect(host.rating.value).toBe(value);
    }
  });
  it('steps over a comma when deleting around it', () => {
    const { type } = setup();
    expect(type('#price', '10000', 2, 'deleteContentBackward').selectionStart).toBe(2);
    expect(type('#price', '10000', 2, 'deleteContentForward').selectionStart).toBe(3);
  });
});
