import { HttpErrorResponse } from '@angular/common/http';
export function apiErrorMessage(error: unknown): string {
  if (
    !(error instanceof HttpErrorResponse) ||
    error.status === 0 ||
    error.status >= 500
  )
    return 'เชื่อมต่อระบบไม่สำเร็จ ข้อมูลที่กรอกยังอยู่ กรุณาลองอีกครั้ง';
  if (error.status === 401) return 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง';
  if (error.status === 403) return 'บัญชีของคุณไม่มีสิทธิ์ทำรายการนี้';
  if (error.status === 404)
    return 'ไม่พบข้อมูลนี้ อาจถูกลบหรือแก้ไขไปแล้ว กรุณาโหลดข้อมูลใหม่';
  if (error.status === 413) return 'ไฟล์มีขนาดใหญ่เกินไป กรุณาเลือกไฟล์ใหม่';
  if (error.status === 429) return 'มีคำขอมากเกินไป กรุณารอสักครู่แล้วลองใหม่';
  return 'ข้อมูลไม่ถูกต้องหรือบันทึกไม่ได้ กรุณาตรวจสอบช่องกรอกและลองอีกครั้ง';
}
export function pageNumbers(page: number, count: number): number[] {
  const start = Math.max(1, Math.min(page - 2, count - 4));
  return Array.from(
    { length: Math.min(5, count) },
    (_, index) => start + index,
  );
}
