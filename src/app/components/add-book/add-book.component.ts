import {Component, OnInit} from '@angular/core';
import {BookType} from "../../entities/book-type";
import {BookTypeService} from "../../services/book-type.service";
import {Book} from "../../entities/book";
import {BookService} from "../../services/book.service";
import {Router} from "@angular/router";
import {FormControl, FormGroup, Validators} from "@angular/forms";
import {FileService} from "../../services/file.service";
import {WebStorageService} from "../../services/web-storage.service";
import {User} from "../../entities/user";


// **** Clear
@Component({
  selector: 'app-add-book',
  templateUrl: './add-book.component.html',
  styleUrl: './add-book.component.css'
})
export class AddBookComponent implements OnInit {

  private declare file: File | null
  protected declare formGroup: FormGroup;
  protected declare bookTypes: BookType[]
  private declare user: User | null
  protected declare book: Book

  // ** Popup
  protected iconMode: 'WARN' | 'ERROR' | 'SUCCESS'= 'WARN';
  public visible: boolean = false;
  protected body!: string;


  constructor(private readonly bookTypeService: BookTypeService,
              private readonly bookService: BookService,
              private readonly fileService: FileService,
              private readonly webStorageService: WebStorageService,
              private readonly router: Router) {
  }

  ngOnInit(): void {
    this.user = this.webStorageService.getUserFormToken()
    this.bookTypeService.initialBookTypes()
    this.bookTypeService.bookTypesObservable.subscribe(bookTypes => (this.bookTypes = bookTypes));
    this.formGroup = new FormGroup({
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
          this.book.title = this.formGroup.get('title')?.value;
          this.book.image = resFile.image
          this.book.description = this.formGroup.get('description')?.value;
          this.book.price = this.formGroup.get('price')?.value;
          this.book.btid = this.formGroup.get('type')?.value;
          this.bookService.createBook(this.book).subscribe(resBook => {
            if (resBook) {
              this.formGroup.reset();
              this.visible = true
              this.iconMode = 'SUCCESS'
              this.body = 'Created Book Successfully'
            }
          }, (errorResponse) => {
            this.visible = true
            this.iconMode = 'WARN'
            this.body = 'Created Book Failed : ' + errorResponse['error']['message'];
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
}
