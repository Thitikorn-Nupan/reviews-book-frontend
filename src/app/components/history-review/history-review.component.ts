import {Component, OnInit} from '@angular/core';
import {Review} from "../../entities/review";
import {ReviewService} from "../../services/review.service";
import {Router} from "@angular/router";
import {UsefulFunctionService} from "../../services/useful-function-service";
import {Book} from "../../entities/book";
import {FormControl, FormGroup, Validators} from "@angular/forms";
import {User} from "../../entities/user";
import {WebStorageService} from "../../services/web-storage.service";


//***** Clear
@Component({
  selector: 'app-history-review',
  templateUrl: './history-review.component.html',
  styleUrl: './history-review.component.css'
})
export class HistoryReviewComponent implements OnInit {

  protected readonly FunctionsService = UsefulFunctionService;
  private declare user : User | null
  // Book Card
  protected bookCard: boolean = false
  protected declare book : Book
  // Form Edit
  protected formEditCard: boolean = false
  protected declare formGroupEdit : FormGroup
  protected declare reviewEdit: Review
  // Table
  protected reviews: Review[] = [];

  // ** Popup
  protected iconMode : 'WARN' | 'ERROR' | 'SUCCESS' = 'WARN';
  public visible : boolean = false;
  protected body! : string;

  constructor(private readonly reviewService: ReviewService,
              private readonly router: Router,
              private readonly webStorageService : WebStorageService) {
  }

  ngOnInit(): void {
    this.user = this.webStorageService.getUserFormToken()
    if (this.user) {
      this.loadReviewsByUserId(this.user.uid)
      this.formGroupEdit = new FormGroup({
        comment: new FormControl(null,Validators.required),
        rating: new FormControl(null,Validators.required)
      })
      this.reviewEdit = new Review()
    }
    else {
      this.visible = true
      this.iconMode = 'ERROR'
      this.body = 'You are not allow here!'
    }
  }

  private loadReviewsByUserId(uid : number) : void {
    this.reviewService.initialReviewsForUser(uid)
    this.reviewService.reviewsForUserObservable.subscribe((reviews : Review[]) : void  => {
      this.reviews = reviews
      this.sortReviewsById()
    })
  }

  // Action buttons
  protected enableBookCard(book: any) {
    this.bookCard = true;
    this.book = book
    // For testing on local
    // this.book.image = book.image.replace('http://thitikorn-nupan.com','http://localhost:4200')
  }

  protected enableFormEdit(review: Review): void {
    this.formEditCard = true
    this.reviewEdit = review // i don't need a two way
    this.formGroupEdit.patchValue({
      comment : this.reviewEdit.comment,
      rating : this.reviewEdit.rating,
    })
  }

  protected editReview(): void {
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
      },(errorResponse): void => {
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

  protected removeReview(rid: number) : void {
    this.reviewService.deleteReviewForUserForPopup(rid,this.user?.uid!).subscribe((res: boolean) => {
      if (res) {
        this.visible = true
        this.iconMode = 'SUCCESS'
        this.body = 'Removed Review Successfully'
        this.reviewService.initialReviewsForUser(this.user?.uid!) // have to update reviewsForUserObservable
      }
    })
  }

  private sortReviewsById(): void {
    this.reviews.sort((a, b) => b.rid - a.rid);
  }

  protected setCloseEvent(): void {
    this.visible = false;
    if (this.body ==='You are not allow here!') {
      this.router.navigate(['']).then(() => { // case another try to access
        this.webStorageService.clearSession()
      })
    }
  }

  protected setOkEvent(): void {
    this.visible = false;
  }

}
