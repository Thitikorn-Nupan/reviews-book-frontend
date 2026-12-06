import {Component, OnInit} from '@angular/core';
import {Login} from "../../entities/register/login";
import {UserRegisterService} from "../../services/user-register.service";
import {FormControl, FormGroup, Validators} from "@angular/forms";
import {WebStorageService} from "../../services/web-storage.service";
import {Router} from "@angular/router";
import {JwtResponse} from "../../entities/register/jwt-response";

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit {

  protected declare form: FormGroup;
  protected declare loginRequest : Login
  // ** Popup
  protected iconMode : 'WARN' | 'ERROR' = 'WARN';
  public visible : boolean = false;
  protected body! : string;

  constructor(private readonly userRegisterService: UserRegisterService,
              private readonly webStorageService: WebStorageService,
              private readonly router: Router) {
  }

  ngOnInit(): void {
    if (this.webStorageService.getUserFormToken() !== null) { // case user still logged in
      this.router.navigate(['']).then(() => location.reload());
    } else {
      this.form = new FormGroup({
          username: new FormControl(null,Validators.required),
          password: new FormControl(null,Validators.required)
        }
      )
    }
  }

  protected login() : void {
    if (this.form.valid) {
      this.loginRequest = new Login()
      const values : any = this.form.value
      this.loginRequest.username = values.username
      this.loginRequest.password = values.password
      this.userRegisterService.loginForPopup(this.loginRequest).subscribe((jwtResponse : JwtResponse) => {
        if (jwtResponse !== null) {
          this.webStorageService.setSession("jwtResponse",jwtResponse);
          this.router.navigate(['']).then(() => {
            window.location.reload();
          })
        }
      },(errorResponse) => {
        this.visible = true
        this.iconMode = 'ERROR'
        this.body = errorResponse['error']['message']
      })
    } else {
      this.visible = true
      this.iconMode = 'WARN'
      this.body = 'Warning invalid input!'
    }
  }

  protected setCloseEvent() : void {
    this.visible = false;
  }

  protected setOkEvent() : void{
    this.visible = false;
  }

}
