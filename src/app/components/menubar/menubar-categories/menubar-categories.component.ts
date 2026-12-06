import {Component, OnInit} from '@angular/core';
import {BookType} from "../../../entities/book-type";
import {BookTypeService} from "../../../services/book-type.service";

// **** Clear
@Component({
  selector: 'menubar-categories',
  templateUrl: './menubar-categories.component.html',
  styleUrl: './menubar-categories.component.css'
})
export class MenubarCategoriesComponent implements OnInit {

  protected declare bookTypes : BookType[]
  protected dropdown : boolean = false

  constructor(private readonly bookTypeService : BookTypeService) {
  }

  ngOnInit(): void {
    this.bookTypeService.initialBookTypes()
    this.bookTypeService.bookTypesObservable.subscribe((bookTypes : BookType[]) => (this.bookTypes = bookTypes));
  }

  protected enableDropdown(): void {
    this.dropdown = !this.dropdown;
  }

}
