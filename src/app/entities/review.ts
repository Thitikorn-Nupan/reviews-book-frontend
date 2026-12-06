import {Book} from "./book";
import {User} from "./user";


export class Review {
  public declare rid: number
  public declare comment: string
  public declare rating: number
  public declare datetime: number
  public declare btid: number
  public declare bid: number
  public declare uid: number
  public declare book : Book
  public declare user : User
}
