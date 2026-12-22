const SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];
const LONG = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];
export const SHORT_MONTHS = SHORT;
export const WEEKDAYS = [
  'จันทร์',
  'อังคาร',
  'พุธ',
  'พฤหัสบดี',
  'ศุกร์',
  'เสาร์',
  'อาทิตย์',
];

/** Formats YYYY, YYYY-MM or YYYY-MM-DD without any time zone conversion. */
export function thaiDate(value: string): string {
  const [year, month, day] = value.split('-');
  return [day && Number(day), month && SHORT[Number(month) - 1], year]
    .filter(Boolean)
    .join(' ');
}
export function thaiMonth(value: string): string {
  const [year, month] = value.split('-');
  return `${LONG[Number(month) - 1]} ${year}`;
}
