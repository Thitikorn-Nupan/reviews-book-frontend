import { inject } from '@angular/core';
import { CanActivateFn, CanDeactivateFn, Router } from '@angular/router';
import { UserRegisterService } from './user-register.service';
import { AlertService } from './alert.service';
import { ConfirmService } from './confirm.service';
export const accessGuard: CanActivateFn = (route, state) => {
  const auth = inject(UserRegisterService);
  const router = inject(Router);
  if (!auth.user())
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url },
    });
  if (route.data['admin'] && auth.user()?.role?.type !== 'admin') {
    inject(AlertService).warning(
      'สำหรับผู้ดูแลระบบ',
      'บัญชีของคุณไม่มีสิทธิ์เข้าถึงหน้านี้',
    );
    return router.createUrlTree(['/books']);
  }
  return true;
};
export interface EditablePage {
  isSaving(): boolean;
  hasUnsavedChanges(): boolean;
}
export const unsavedChangesGuard: CanDeactivateFn<EditablePage> = (
  component,
) => {
  if (component.isSaving()) {
    inject(AlertService).warning(
      'กำลังบันทึกข้อมูล',
      'กรุณารอให้ทำรายการเสร็จก่อนเปลี่ยนหน้า',
    );
    return false;
  }
  return (
    !component.hasUnsavedChanges() ||
    inject(ConfirmService).ask({
      title: 'ออกจากหน้านี้?',
      detail: 'ข้อมูลที่แก้ไขยังไม่ได้บันทึก คุณต้องการออกจากหน้านี้หรือไม่?',
      label: 'ออกจากหน้านี้',
    })
  );
};
