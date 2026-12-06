import {Component, OnInit} from '@angular/core';
import {Book} from "../../entities/book";
import {BookType} from "../../entities/book-type";
import {BookService} from "../../services/book.service";
import {ActivatedRoute, ParamMap, Router} from "@angular/router";
import {BookTypeService} from "../../services/book-type.service";
import {FormControl, FormGroup, Validators} from "@angular/forms";
import {User} from "../../entities/user";
import {FileService} from "../../services/file.service";
import {WebStorageService} from "../../services/web-storage.service";

@Component({
  selector: 'app-manage-books',
  templateUrl: './manage-books.component.html',
  styleUrl: './manage-books.component.css'
})
export class ManageBooksComponent implements OnInit{
  protected declare books: Book[]
  protected declare booksByCategory: Book[];
  protected declare bookType: BookType
  protected declare bookTypes: BookType[]

  private declare file: File | null
  protected declare formGroup: FormGroup;
  private declare user: User | null
  protected declare book: Book
  protected visibleForm: boolean = false;

  // ** Popup
  protected iconMode: 'WARN' | 'ERROR' | 'SUCCESS'= 'WARN';
  public visible: boolean = false;
  protected body!: string;

  constructor(private readonly booksService: BookService,
              private readonly bookTypeService: BookTypeService,
              private readonly fileService: FileService,
              private readonly webStorageService: WebStorageService,
              private readonly activatedRoute: ActivatedRoute,
              private readonly router: Router) {}

  ngOnInit(): void {
    this.loadBookTypeAndBooks()
    this.bookTypeService.initialBookTypes()
    this.loadBookTypes()
    this.user = this.webStorageService.getUserFormToken()
    this.bookTypeService.initialBookTypes()
    this.bookTypeService.bookTypesObservable.subscribe(bookTypes => (this.bookTypes = bookTypes));
    this.formGroup = new FormGroup({
      bid: new FormControl(null, Validators.required),
      title: new FormControl(null, Validators.required),
      description: new FormControl(null, Validators.required),
      price: new FormControl(null, Validators.required),
      file: new FormControl(null, Validators.required),
      type: new FormControl(null, Validators.required)
    })
    if (this.user === null || this.user.authorities !== 'ADMIN') {
      this.visible = true
      this.iconMode = 'ERROR'
      this.body = 'You are not allow here!'
    }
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
    this.booksService.getBooksByTypeCountReviews(this.bookType.btid).subscribe((books: Book[]) => (this.booksByCategory = books))
  }

  private loadBookTypes() : void {
    this.bookTypeService.bookTypesObservable.subscribe((bookTypes : BookType[]) => this.bookTypes = bookTypes)
  }

  protected onSelectBookType(bookType: BookType) {
    this.bookType = bookType
    this.loadBooks()
  }

  protected uploadFileFromInputToAttribute(event: any): void {
    const file: File = event.target.files[0];
    if (file) {
      this.file = file;
    } else {
      this.file = null;
    }
  }

  protected onSubmit(): void {
    if (this.formGroup.valid) {
      if (this.file) {
        this.fileService.upload(this.file).subscribe((resFile: { image: string, size: number }) => {
          this.book = new Book()
          this.book.bid = this.formGroup.get('bid')?.value;
          this.book.title = this.formGroup.get('title')?.value;
          this.book.image = resFile.image
          this.book.description = this.formGroup.get('description')?.value;
          this.book.price = this.formGroup.get('price')?.value;
          this.book.btid = this.formGroup.get('type')?.value;
          this.booksService.updateBook(this.book).subscribe(resBook => {
            if (resBook) {
              this.formGroup.reset();
              this.visible = true
              this.iconMode = 'SUCCESS'
              this.body = 'Update Book Successfully'
              this.loadBooks()
            }
          }, (errorResponse) => {
            this.visible = true
            this.iconMode = 'WARN'
            this.body = 'Update Book Failed : ' + errorResponse['error']['message'];
          })
        }, (errorResponse) => {
          if (errorResponse['error']['message']) {
            this.visible = true
            this.iconMode = 'WARN'
            this.body = 'Updated Book Failed : ' + errorResponse['error']['message'];
          }
        })
      }
    }
    else {
      this.visible = true
      this.iconMode = 'WARN'
      this.body = 'Warning invalid input!'
    }
  }

  protected setCloseEvent(): void {
    this.visible = false;
    if (this.body ==='Token is expiry! Login again' || this.body ==='You are not allow here!') {
      this.router.navigate(['']).then(() => (this.webStorageService.clearSession()))
    }
  }

  protected setOkEvent(): void {
    this.visible = false;
    // this.router.navigate(['']).then(() => (this.webStorageService.clearSession()))
  }

  protected enableFormEdit(book: Book) {
    this.book = book
    this.visibleForm = true
    this.formGroup.patchValue({
      bid : this.book.bid,
      title : this.book.title,
      description : this.book.description,
      price : this.book.price,
      type : this.book.btid
    })
  }
}
