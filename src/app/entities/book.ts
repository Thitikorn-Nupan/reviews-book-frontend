interface Review {
  rid: number,
  comment: string,
  rating: number,
  datetime: number,
  user: {
    uid: number,
    username: string,
    authorities: string
  }
}

export class Book {
  public declare bid: number
  public declare title: string
  public declare description: string
  public declare price: number
  public declare image: string
  public declare btid: number
  public declare reviews : Review[]
  public declare totalReviews: number
}
