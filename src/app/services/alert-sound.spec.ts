import { AlertService } from './alert.service';
describe('Notification sound', () => {
  let alerts: AlertService;
  beforeEach(() => {
    localStorage.removeItem('review-books-sound');
    alerts = new AlertService();
  });
  afterEach(() => {
    alerts.ngOnDestroy();
    localStorage.removeItem('review-books-sound');
  });
  it('plays only after audio has been unlocked and respects mute', () => {
    const oscillator = {
      frequency: { value: 0 },
      connect: () => {},
      disconnect: () => {},
      start: jasmine.createSpy(),
      stop: () => {},
      onended: null,
    };
    const context = {
      state: 'running',
      currentTime: 0,
      destination: {},
      close: () => Promise.resolve(),
      createOscillator: jasmine.createSpy().and.returnValue(oscillator),
      createGain: () => ({
        gain: {
          setValueAtTime: () => {},
          linearRampToValueAtTime: () => {},
          exponentialRampToValueAtTime: () => {},
        },
        connect: () => {},
        disconnect: () => {},
      }),
    };
    spyOn(window as any, 'AudioContext').and.returnValue(context);
    alerts.success('ก่อนคลิก');
    expect(context.createOscillator).not.toHaveBeenCalled();
    alerts.unlockSound();
    alerts.success('บันทึกแล้ว');
    const count = context.createOscillator.calls.count();
    expect(count).toBeGreaterThan(0);
    alerts.toggleSound();
    alerts.error('ผิดพลาด');
    expect(context.createOscillator.calls.count()).toBe(count);
  });
  it('still displays feedback when browser audio is unavailable', () => {
    spyOn(window as any, 'AudioContext').and.throwError('Audio blocked');
    expect(() => {
      alerts.unlockSound();
      alerts.error('ทำรายการไม่สำเร็จ');
    }).not.toThrow();
    expect(alerts.alerts()[0].title).toBe('ทำรายการไม่สำเร็จ');
  });
});
