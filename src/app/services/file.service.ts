import {Injectable} from '@angular/core';
import {HttpClient, HttpHeaders} from "@angular/common/http";
import {Observable} from "rxjs";
import {environment} from "../../environments/environment.development";
import {JwtResponse} from "../entities/register/jwt-response";

@Injectable({
  providedIn: 'root'
})
export class FileService {

  // *** if you use Subject<*> when you change another page and back. subscript() won't work
  private readonly baseUrl : string = environment.baseUrl+'/file';
  private declare jwtResponse : JwtResponse;

  constructor(private http: HttpClient) {
    this.jwtResponse = JSON.parse(sessionStorage.getItem("jwtResponse")!);
  }

  public upload(file : File): Observable<any> {
    // let headers = new HttpHeaders();
    // headers = headers.append('Content-Type', 'multipart/form-data');
    // headers = headers.append('enctype', 'multipart/form-data');
    // ** work
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.jwtResponse.token}`} );
    const formData = new FormData();
    formData.append("file", file);
    formData.append("reportProgress", "true");
    return this.http.post<any>(`${this.baseUrl}/upload`, formData,{headers} );
  }

}
