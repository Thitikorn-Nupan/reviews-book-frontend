import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {BookType} from "../entities/book-type";
import {ReplaySubject} from "rxjs";
import {environment} from "../../environments/environment.development";

@Injectable({
  providedIn: 'root'
})
export class BookTypeService {

  private readonly baseUrl : string = environment.baseUrl+'/bookType';
  public bookTypesObservable : ReplaySubject<BookType[]>;

  constructor(private http: HttpClient) {
    this.bookTypesObservable = new ReplaySubject<BookType[]>();
  }

  public initialBookTypes() {
    this.http.get<BookType[]>(`${this.baseUrl}/selectAll`).subscribe((res: BookType[]) => {
      this.bookTypesObservable.next(res);
    })
  }

}
