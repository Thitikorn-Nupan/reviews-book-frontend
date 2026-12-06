import {Component, OnInit} from '@angular/core';
import {BookService} from "../../services/book.service";
import {ActivatedRoute, Router} from "@angular/router";
import {Book} from "../../entities/book";
import {UsefulFunctionService} from "../../services/useful-function-service";
import {ReviewService} from "../../services/review.service";
import {Review} from "../../entities/review";
import {FormControl, FormGroup, Validators} from "@angular/forms";
import {WebStorageService} from "../../services/web-storage.service";
import {User} from "../../entities/user";

//***** Clear
@Component({
  selector: 'app-review',
  templateUrl: './review.component.html',
  styleUrl: './review.component.css'
})
export class ReviewComponent implements OnInit {

  protected readonly FunctionsService = UsefulFunctionService;
  private declare user : User | null
  // Main Book for Reviews
  protected declare book: Book;
  // Form Review
  protected disableReviewButton : boolean = true;
  protected declare review : Review
  protected declare formGroupCreate : FormGroup;

  // ** Popup
  protected iconMode : 'WARN' | 'ERROR' | 'SUCCESS' = 'WARN';
  public visible : boolean = false;
  protected body! : string;

  constructor(
              private readonly activatedRoute: ActivatedRoute,
              private readonly router: Router,
              private readonly bookService: BookService,
              private readonly reviewService: ReviewService,
              private readonly webStorageService:WebStorageService) {
  }

  ngOnInit(): void {
    this.user = this.webStorageService.getUserFormToken()
    this.disableReviewButton = this.user === null;
    this.formGroupCreate = new FormGroup({
      comment : new FormControl('',Validators.required),
      rating : new FormControl('0.0',[Validators.maxLength(4),Validators.required]),
    })
    this.loadBook()
  }


  private loadBook() : void {
    this.activatedRoute.queryParamMap.subscribe((params) => {
      if (params.has("bid")) {
        this.bookService.getBookById(Number(params.get("bid"))).subscribe((book: Book) => {
          this.book = book
          // For testing on local
          //  if (this.book.image) {
          //    this.book.image = book.image.replace('http://thitikorn-nupan.com','http://localhost:4200')
          //  }
          this.sortReviewsById()
        })
      }
      else {
        this.router.navigate([''])
      }
    })
  }

  protected onSubmit() : void {
    if (this.formGroupCreate.valid && this.user) {
      this.review = new Review()
      this.review.bid = this.book.bid
      this.review.uid = this.user.uid
      this.review.datetime = UsefulFunctionService.createUnixTime()
      this.review.comment = this.formGroupCreate.get('comment')?.value
      this.review.rating = this.formGroupCreate.get('rating')?.value
      this.reviewService.createReviewForPopup(this.review).subscribe((res: any) => {
        if (res) {
          this.visible = true
          this.iconMode = 'SUCCESS'
          this.body = 'Created Review Successfully'
        }
      },(errorResponse) => {
        if (errorResponse['error']['message']) {
          this.visible = true
          this.iconMode = 'ERROR'
          this.body = errorResponse['error']['message']
        }
      })
      setTimeout(() => (this.loadBook()),500) // have to wait
    } else {
      this.visible = true
      this.iconMode = 'WARN'
      this.body = 'Rating is max 5 And Length is max 3'
    }
  }

  private sortReviewsById() : void  {
    this.book?.reviews?.sort((a, b) => b.rid - a.rid);
  }

  protected setCloseEvent() : void  {
    this.visible = false;
  }

  protected setOkEvent() : void  {
    this.visible = false;
  }

}
