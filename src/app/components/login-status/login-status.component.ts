import {Component, OnInit} from '@angular/core';
import {UsefulFunctionService} from "../../services/useful-function-service";
import {JwtResponse} from "../../entities/register/jwt-response";
import * as jwt_decode from "jwt-decode";
import {User} from "../../entities/user";
import {WebStorageService} from "../../services/web-storage.service";


// ***** Clear
@Component({
  selector: 'rb-login-status',
  templateUrl: './login-status.component.html',
  styleUrl: './login-status.component.css'
})
export class LoginStatusComponent implements OnInit {

  protected readonly FunctionsService = UsefulFunctionService;
  protected readonly Number = Number;
  protected declare user : User | null
  protected declare jwtResponse: JwtResponse;
  protected declare tokenExpiry : number | null;
  protected enableCard: boolean = true;

  constructor(private readonly webStorageService: WebStorageService) {
  }

  ngOnInit(): void {
    this.user = this.webStorageService.getUserFormToken();
    this.jwtResponse = this.webStorageService.getSession("jwtResponse");
    this.tokenExpiry = this.webStorageService.getTokenExpiry()
    if (this.jwtResponse === null) {
      this.jwtResponse = new JwtResponse();
      this.jwtResponse.token = ""
    }
  }

}
