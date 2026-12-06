import { Injectable } from '@angular/core';
import {HttpClient, HttpHeaders} from "@angular/common/http";
import {ReplaySubject} from "rxjs";

import {environment} from "../../environments/environment.development";
import {Review} from "../entities/review";
import {JwtResponse} from "../entities/register/jwt-response";
import {Router} from "@angular/router";
import {WebStorageService} from "./web-storage.service";

@Injectable({
  providedIn: 'root'
})
export class ReviewService {

  private readonly baseUrl = environment.baseUrl +'/review';
  public reviewsForAdminObservable: ReplaySubject<Review[]>;
  public reviewsForUserObservable: ReplaySubject<Review[]>;
  private jwtResponse : JwtResponse;

  constructor(private http: HttpClient,private router: Router,private webStorageService:WebStorageService) {
    this.reviewsForAdminObservable = new ReplaySubject<Review[]>();
    this.reviewsForUserObservable = new ReplaySubject<Review[]>();
    this.jwtResponse = this.webStorageService.getSession("jwtResponse");
  }

  // ** Admin
  public initialReviewsForAdmin() {
    try {
      const headers = new HttpHeaders({ Authorization: `Bearer ${this.jwtResponse.token}`} );
      this.http.get<Review[]>(`${this.baseUrl}/selectAllIncludeRelation`, {headers}).subscribe((res: Review[]) =>
          (this.reviewsForAdminObservable.next(res)),
        (error: Error) => {
        this.router.navigate(['']).then(() => {
          this.webStorageService.clearSession()
          alert('login again');
        })
      })
    } catch (e) { // case another role try access
      this.router.navigate(['']).then(() => {
        this.webStorageService.clearSession()
        alert('login again');
      })
    }
  }

  public deleteReviewForAdmin(rid : number) {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.jwtResponse.token}`} );
    this.http.delete<boolean>(`${this.baseUrl}/deleteOne?rid=${rid}`,{headers}).subscribe((res: boolean) => {
      if (res) {
        alert('delete review successfully');
        this.initialReviewsForAdmin() // have to update reviewsForAdminObservable
      }
    })
  }

  public deleteReviewForAdminForPopup(rid : number) {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.jwtResponse.token}`} );
    return this.http.delete<boolean>(`${this.baseUrl}/deleteOne?rid=${rid}`,{headers})
  }


  // ** User
  public initialReviewsForUser(uid : number) {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.jwtResponse.token}`} );
    this.http.get<Review[]>(`${this.baseUrl}/selectAllIncludeRelationByUserId?uid=${uid}`, {headers}).subscribe((res: Review[]) =>
      (this.reviewsForUserObservable.next(res)),
      (error: Error) => {
      this.router.navigate(['']).then(() => {
        this.webStorageService.clearSession()
        alert('login again');
      })
    })
  }

  public deleteReviewForUser(rid : number, uid : number) {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.jwtResponse.token}`} );
    this.http.delete<boolean>(`${this.baseUrl}/deleteOne?rid=${rid}`,{headers}).subscribe((res: boolean) => {
      if (res) {
        alert('delete review successfully');
        this.initialReviewsForUser(uid) // have to update reviewsForUserObservable
      }
    })
  }

  public deleteReviewForUserForPopup(rid : number, uid : number) {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.jwtResponse.token}`} );
    return  this.http.delete<boolean>(`${this.baseUrl}/deleteOne?rid=${rid}`,{headers})
  }


  // ** POST , PUT , DELETE
  public createReview(review : Review) {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.jwtResponse.token}`} );
    this.http.post<any>(`${this.baseUrl}/insertOne`,review,{headers}).subscribe((res: any) => {
      if (res) {
        alert('create review successfully');
      }
    },(errorResponse) => {
      if (errorResponse['error']['message']) {
        alert('create review failed cause '+ errorResponse['error']['message']);
      }
      this.router.navigate(['']).then(() => {
        this.webStorageService.clearSession()
        alert('token expiry! login again');
      })
    })
  }

  public createReviewForPopup(review : Review) {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.jwtResponse.token}`} );
    return this.http.post<any>(`${this.baseUrl}/insertOne`,review,{headers})
  }

  public updateReview(review : Review) {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.jwtResponse.token}`} );
    this.http.put<boolean>(`${this.baseUrl}/updateOne`,review,{headers}).subscribe((res: boolean) => {
      if (res) {
        alert('update review successfully');
      }
    },(errorResponse) => {
      if (errorResponse['error']['message']) {
        alert('update review failed cause '+ errorResponse['error']['message']);
      }
      this.router.navigate(['']).then(() => {
        this.webStorageService.clearSession()
        alert('token expiry! login again');
      })
    })
  }

  public updateReviewForPopup(review : Review) {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.jwtResponse.token}`} );
    return this.http.put<boolean>(`${this.baseUrl}/updateOne`,review,{headers})
  }
}
