import { Injectable } from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {environment} from "../../environments/environment.development";
import {JwtResponse} from "../entities/register/jwt-response";
import {Login} from "../entities/register/login";
import {Router} from "@angular/router";
import {WebStorageService} from "./web-storage.service";

// **** Clear
@Injectable({
  providedIn: 'root'
})
export class UserRegisterService {

  private readonly baseUrl = environment.baseUrl+'/register';

  constructor(private http: HttpClient, private router: Router,private webStorageService: WebStorageService) { }

  public login(login : Login) {
    this.http.post<JwtResponse>(`${this.baseUrl}/login`,login).subscribe(jwtResponse => {
      if (jwtResponse !== null) {
        this.webStorageService.setSession("jwtResponse",jwtResponse);
        this.router.navigate(['']).then(() => {
          window.location.reload();
        })
      }
    },(errorResponse) => {
        alert('login failed cause '+ errorResponse['error']['message']);
        window.location.reload();
    })
  }

  public loginForPopup(login : Login) {
    return this.http.post<JwtResponse>(`${this.baseUrl}/login`,login)
  }

  public signIn (login : Login) {
    this.http.post<Boolean>(`${this.baseUrl}/signIn`,login).subscribe(response => {
      if (response) {
        this.login(login)
      } // else mean username exists
    },(errorResponse) => {
      alert('sign in failed cause '+ errorResponse['error']['message']);
    })
  }

  public signInForPopup (login : Login) {
    return this.http.post<Boolean>(`${this.baseUrl}/signIn`,login)
  }
}
