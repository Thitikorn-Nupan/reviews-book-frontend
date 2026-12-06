import {Injectable} from '@angular/core';
import {HttpClient, HttpHeaders} from "@angular/common/http";
import {Observable, ReplaySubject} from "rxjs";
import {Book} from "../entities/book";
import {environment} from "../../environments/environment.development";
import {JwtResponse} from "../entities/register/jwt-response";

@Injectable({
  providedIn: 'root'
})
export class BookService {

  // *** if you use Subject<*> when you change another page and back. subscript() won't work
  private readonly baseUrl : string = environment.baseUrl+'/book';
  private declare jwtResponse : JwtResponse;
  public booksObservable: ReplaySubject<Book[]>;

  constructor(private http: HttpClient) {
    this.booksObservable = new ReplaySubject<Book[]>();
    this.jwtResponse = JSON.parse(sessionStorage.getItem("jwtResponse")!);
  }

  public initialBooksT(bid:number) {
    this.http.get<Book[]>(`${this.baseUrl}/selectOneIncludeReviews?bid=${bid}`).subscribe((res: Book[]) => {
      this.booksObservable.next(res);
    })
  }

  public initialBooks() {
    this.http.get<Book[]>(`${this.baseUrl}/selectAll`).subscribe((res: Book[]) => {
      this.booksObservable.next(res);
    })
  }

  public getBooksByTypeCountReviews(btid : number) {
    return this.http.get<Book[]>(`${this.baseUrl}/selectAllByTypeCountReviews?btid=${btid}`)
  }

  public getBookById(bid : number) {
    return this.http.get<Book>(`${this.baseUrl}/selectOneIncludeReviews?bid=${bid}`)
  }


  public createBook (book : Book): Observable<Boolean> {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.jwtResponse.token}`} );
    return this.http.post<any>(`${this.baseUrl}/insertOne`, book,{headers} );
  }

  public updateBook (book : Book): Observable<Boolean> {
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.jwtResponse.token}`} );
    return this.http.put<any>(`${this.baseUrl}/updateOne?bid=${book.bid}`, book,{headers} );
  }

}
