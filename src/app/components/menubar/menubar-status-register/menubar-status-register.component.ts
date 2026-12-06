import {Component, OnInit} from '@angular/core';
import {JwtResponse} from "../../../entities/register/jwt-response";
import {Router} from "@angular/router";
import {User} from "../../../entities/user";
import {WebStorageService} from "../../../services/web-storage.service";


// **** Clear
@Component({
  selector: 'menubar-status-register',
  templateUrl: './menubar-status-register.component.html',
  styleUrl: './menubar-status-register.component.css'
})
export class MenubarStatusRegisterComponent implements OnInit {

  protected declare user : User | null
  protected declare jwtResponse : JwtResponse

  constructor(private readonly router: Router,
              private readonly webStorageService: WebStorageService) {
  }

  ngOnInit() : void {
    this.user = this.webStorageService.getUserFormToken()
    this.jwtResponse = this.webStorageService.getSession("jwtResponse");
    if (this.jwtResponse === null) {
      this.jwtResponse = new JwtResponse()
      this.jwtResponse.token = ''
    }
  }

  protected logout(): void {
    this.router.navigate(['']).then(() => (this.webStorageService.clearSession()))
  }

}
