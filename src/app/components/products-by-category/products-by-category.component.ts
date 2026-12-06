import { Component, OnInit} from '@angular/core';
import {BookService} from "../../services/book.service";
import {Book} from "../../entities/book";
import {ActivatedRoute, ParamMap} from "@angular/router";
import {BookType} from "../../entities/book-type";

// **** Clear
@Component({
  selector: 'app-products-by-category',
  templateUrl: './products-by-category.component.html',
  styleUrl: './products-by-category.component.css'
})
export class ProductsByCategoryComponent implements OnInit{

  protected declare books: Book[]
  protected declare booksByCategory: Book[];
  protected declare booksByCategoryAndPageNumber: Book[];
  protected declare bookType: BookType
  protected pageSelected: number = 1
  protected declare totalPageNumber: number

  constructor(private readonly booksService: BookService,
              private readonly activatedRoute: ActivatedRoute) {}

  ngOnInit(): void {
    this.loadBookTypeAndBooks()
  }

  private loadBookTypeAndBooks() : void {
    this.bookType = new BookType()
    // Note use => subscribe() for dynamic mean when user choose category subscribe(() => { ... }) method will work
    this.activatedRoute.queryParamMap.subscribe((params : ParamMap) : void => {
      if (params.has("btid")) { // check query param is it exist?
        this.bookType.btid = Number(params.get("btid")!)
        this.bookType.type = params.get("type")!
      }
      else {
        this.bookType.btid = 1
        this.bookType.type = "Drama"
      }
      this.loadBooks()
    })
  }

  private loadBooks() : void {
     this.booksService.getBooksByTypeCountReviews(this.bookType.btid).subscribe((books: Book[]) => {
       this.booksByCategory = books
       this.totalPageNumber = this.booksByCategory.length
       this.pageSelected = 1
       this.manageBooksByPage(this.pageSelected )
     })
  }

  protected manageBooksByPage(page: number): void {
    setTimeout(() => {
      const pageSize: number = 6
      let start: number = (page - 1) * pageSize
      let end: number = start + pageSize - 1
      let booksHolds: Book[] = this.booksByCategory;
      this.booksByCategoryAndPageNumber = []
      for (let i: number = start; i <= end; i++) {
        if (page == this.getTotalPageNumberAsArray().length) { //
          end = this.booksByCategory.length - 1
        }
        this.booksByCategoryAndPageNumber.push(booksHolds[i])
      }
    },500)
  }

  protected getTotalPageNumberAsArray(): number[] {
    // Math.ceil() Up (to the ceiling) if data have decimal ex, 1.1 => 2 , 1.2 => 2
    let totalPage: number = Math.ceil(this.totalPageNumber / 6);
    let arrayTotal: number[] = [];
    for (let i: number = 1; i <= totalPage; i++) {
      arrayTotal.push(i);
    }
    return arrayTotal;
  }

  protected setPageNumberSelect(page: number): void {
    this.pageSelected = page
    this.manageBooksByPage(this.pageSelected)
  }

  protected onUpdatePagePagination(condition: 'P' | 'N'): void {
    if (condition == 'P') {
      this.pageSelected -= 1
    } else {
      this.pageSelected += 1
    }
    this.manageBooksByPage(this.pageSelected)
  }

}
