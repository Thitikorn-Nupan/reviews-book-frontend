import {Component, EventEmitter, Input, Output} from '@angular/core';


@Component({
  selector: 'pop-up',
  templateUrl: './popup.component.html',
  styleUrl: './popup.component.css'
})
export class PopupComponent {
  @Input()
  public visible : boolean = true;
  @Input()
  public body! : string ;
  @Input()
  public iconMode! : 'WARN' | 'ERROR' | 'CONFIRM' | 'SUCCESS';
  @Output()
  public okEvent: EventEmitter<any> = new EventEmitter();
  @Output()
  public closeEvent: EventEmitter<any> = new EventEmitter();

  constructor() {}

  protected getOkEvent() {
    this.okEvent.emit()
  }

  protected getCloseEvent() {
    this.closeEvent.emit()
  }
}
