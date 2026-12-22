import { FormControl, FormGroup, Validators } from '@angular/forms';
import { notBlank } from '../forms/input-rules';
export function createReviewForm() {
  return new FormGroup({
    comment: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(10000),
        notBlank,
      ],
    }),
    rating: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0),
      Validators.max(5),
      (control) =>
        control.value === null ||
        Math.abs(
          Number(control.value) * 10 - Math.round(Number(control.value) * 10),
        ) < 1e-8
          ? null
          : { precision: true },
    ]),
  });
}
