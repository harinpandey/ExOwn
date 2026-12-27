export const FREE_POSTS = 4;
export const POSTING_PRICES = { SELL: 19, EXCHANGE: 9, RENT: 29, SERVICE: 39 } as const;
export type PostingKind = keyof typeof POSTING_PRICES;
export const SPONSOR_PRICES = { CATEGORY:149, SEARCH:249, HOMEPAGE:399 } as const;
export type SponsorPlacement = keyof typeof SPONSOR_PRICES;
export const SPONSOR_DAYS = 7;
export function postingKind(type?:string,exchange?:boolean):PostingKind {
 return type==="RENT"?"RENT":type==="SERVICE"?"SERVICE":exchange?"EXCHANGE":"SELL";
}
