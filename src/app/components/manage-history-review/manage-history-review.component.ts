import {Component, OnInit} from '@angular/core';
import {Review} from "../../entities/review";
import {ReviewService} from "../../services/review.service";
import {Book} from "../../entities/book";
import {UsefulFunctionService} from "../../services/useful-function-service";
import {FormControl, FormGroup, Validators} from "@angular/forms";
import { Router} from "@angular/router";
import {WebStorageService} from "../../services/web-storage.service";

// **** Clear
@Component({
  selector: 'app-manage-history-review',
  templateUrl: './manage-history-review.component.html',
  styleUrl: './manage-history-review.component.css'
})
export class ManageHistoryReviewComponent implements OnInit {

  protected readonly FunctionsService = UsefulFunctionService;
  // Table
  protected declare reviews: Review[];
  protected declare reviewsForSearch: Review[];
  // User owner review Card
  protected ownerReviewCard : boolean = false
  protected declare ownerReview: {
    username: string,
    authorities: string
  }
  // Book Card
  protected bookCard: boolean = false
  protected declare book: Book
  // Form Edit
  protected formEditCard: boolean = false
  protected declare formGroupEdit : FormGroup
  protected declare reviewEdit: Review
  // Form Search
  protected title: string = "";

  // ** Popup
  protected iconMode : 'WARN' | 'ERROR' | 'SUCCESS' = 'WARN';
  public visible : boolean = false;
  protected body! : string;
  constructor(private readonly reviewService: ReviewService,
              private readonly webStorageService: WebStorageService,
              private readonly router: Router) {
  }

  ngOnInit(): void {
    this.reviewService.initialReviewsForAdmin() // load/publish then
    this.reviewService.reviewsForAdminObservable.subscribe((reviews: Review[]) => {
      this.reviews = reviews
      this.reviewsForSearch = this.reviews
      this.sortReviewsById()
    })
    // Table
    // Book Card
    this.book = new Book()
    // User owner review Card
    this.ownerReview = {
      username: "",
      authorities: ""
    }
    // Form Edit
    this.formGroupEdit = new FormGroup({
      comment: new FormControl(null,Validators.required),
      rating: new FormControl(null,Validators.required)
    })
    this.reviewEdit = new Review()
  }

  protected enableFormEdit(review: Review) : void {
    this.formEditCard = true
    this.reviewEdit = review // i don't need a two way
    this.formGroupEdit.patchValue({
      comment : this.reviewEdit.comment,
      rating  : this.reviewEdit.rating,
    })
  }

  protected removeReview(rid: number) : void {
    this.reviewService.deleteReviewForAdminForPopup(rid).subscribe((res: boolean) => {
      if (res) {
        this.visible = true
        this.iconMode = 'SUCCESS'
        this.body = 'Removed Review Successfully'
        this.reviewService.initialReviewsForAdmin() // have to update reviewsForAdminObservable
      }
    })
  }

  protected editReview() {
    if (this.formGroupEdit.valid) {
      const values : any = this.formGroupEdit.value
      this.reviewEdit.rating = values.rating
      this.reviewEdit.comment = values.comment
      this.reviewService.updateReviewForPopup(this.reviewEdit).subscribe((res: boolean) => {
        if (res) {
          this.visible = true
          this.iconMode = 'SUCCESS'
          this.body = 'Edited Review Successfully'
        }
      },(errorResponse) => {
        if (errorResponse['error']['message']) {
          this.visible = true
          this.iconMode = 'ERROR'
          this.body = errorResponse['error']['message']
        }
      })
    } else {
      this.visible = true
      this.iconMode = 'WARN'
      this.body = 'Inputs are invalid'
    }
  }

  // Actions cards
  protected enableOwnerReviewCard(user: any): void {
    this.ownerReviewCard = true;
    this.bookCard = false;
    this.ownerReview = user
  }

  protected enableBookCard(book: any): void {
    this.bookCard = true;
    this.ownerReviewCard = false;
    this.book = book
    // For testing on local
    // this.book.image = book.image.replace('http://thitikorn-nupan.com','http://localhost:4200')
  }

  // Search Mode
  protected onSearchMode(): void {
    this.reviewsForSearch = this.reviews.filter((review) => review.book.title.startsWith(this.title))
    if (this.reviewsForSearch.length === 0) {
      this.reviewsForSearch = this.reviews
    }
  }

  private sortReviewsById() : void  {
    this.reviewsForSearch.sort((a, b) => b.rid - a.rid);
  }

  protected setCloseEvent()  : void  {
    this.visible = false;
    if (this.iconMode ==='ERROR') {
      this.router.navigate(['']).then(() => (this.webStorageService.clearSession()))
    }
  }

  protected setOkEvent() : void  {
    this.visible = false;
  }
}
