import {Component, OnInit} from '@angular/core';
import {Login} from "../../entities/register/login";
import {UserRegisterService} from "../../services/user-register.service";
import {FormControl, FormGroup, Validators} from "@angular/forms";
import {WebStorageService} from "../../services/web-storage.service";
import {Router} from "@angular/router";
import {JwtResponse} from "../../entities/register/jwt-response";

@Component({
  selector: 'app-sign-in',
  templateUrl: './sign-in.component.html',
  styleUrl: './sign-in.component.css'
})
export class SignInComponent implements OnInit{

  protected declare form : FormGroup;
  protected declare loginRequest : Login
  // ** Popup
  protected iconMode : 'WARN' | 'ERROR' = 'WARN';
  public visible : boolean = false;
  protected body! : string;

  constructor(private readonly userRegisterService: UserRegisterService,
              private readonly webStorageService: WebStorageService,
              private readonly router: Router) {}

  ngOnInit(): void {
    this.form = new FormGroup({
        username: new FormControl(null,Validators.required),
        password: new FormControl(null,Validators.required)
      }
    )
 }

  protected signInThenLogin() : void {
    if (this.form.valid) {
      this.loginRequest = new Login()
      this.loginRequest.username = this.form.get('username')?.value;
      this.loginRequest.password = this.form.get('password')?.value;
      this.userRegisterService.signInForPopup(this.loginRequest).subscribe(response => {
        if (response) {
          this.userRegisterService.loginForPopup(this.loginRequest).subscribe((jwtResponse : JwtResponse) : void => {
            this.webStorageService.setSession("jwtResponse",jwtResponse);
            this.router.navigate(['']).then(() => (window.location.reload()))
          })
        } // else mean username exists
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

  protected setOkEvent()  : void {
    this.visible = false;
  }

}
