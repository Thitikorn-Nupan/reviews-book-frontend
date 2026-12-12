import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ReviewComponent } from './review.component';
import { StyledSelectComponent } from '../styled-select/styled-select.component';
import { BookLoadingComponent } from '../book-loading/book-loading.component';
import { unsavedChangesGuard } from '../../services/access.guard';

@NgModule({
  declarations: [ReviewComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    StyledSelectComponent,
    BookLoadingComponent,
    RouterModule.forChild([{ path: '', component: ReviewComponent, canDeactivate: [unsavedChangesGuard] }]),
  ],
})
export class ReviewModule {}
