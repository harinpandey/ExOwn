export type ObjectId = "box" | "laptop" | "lamp" | "books" | "phone" | "headphones" | "gamepad" | "cycle" | "chair" | "room" | "roommates" | "ticket" | "train" | "news" | "toolkit" | "exchange" | "profile" | "chat" | "shield" | "request" | "compare" | "shirt";
export type ObjectSpec = { id: ObjectId; label: string; href: string; actionOn: string; actionOff: string; description: string; startsActive?: boolean };

export const CATALOG: Record<ObjectId, ObjectSpec> = {
  box: {id:"box",label:"Moving box",href:"/search?q=hostel%20essentials",actionOn:"Close the box",actionOff:"Open the box",description:"Open the cardboard flaps and discover campus essentials.",startsActive:true},
  laptop: {id:"laptop",label:"Laptop",href:"/search?q=laptop",actionOn:"Close the laptop",actionOff:"Open the laptop",description:"Open the hinge and inspect the keyboard, screen and metal chassis.",startsActive:true},
  lamp: {id:"lamp",label:"Desk lamp",href:"/search?q=desk%20lamp",actionOn:"Switch lamp off",actionOff:"Switch lamp on",description:"Switch the light on and off; inspect its shade and metal stand.",startsActive:false},
  books: {id:"books",label:"Textbooks",href:"/search?category=books-sports-hobbies",actionOn:"Close the book",actionOff:"Open the book",description:"Open the top cover and inspect the layered paper edges.",startsActive:false},
  phone: {id:"phone",label:"Smartphone",href:"/search?category=mobiles-gadgets",actionOn:"Turn screen off",actionOff:"Turn screen on",description:"Inspect the screen, camera lenses and buttons.",startsActive:true},
  headphones: {id:"headphones",label:"Headphones",href:"/search?category=accessories",actionOn:"Fold headphones",actionOff:"Unfold headphones",description:"Fold the ear cups and rotate the padded headband.",startsActive:true},
  gamepad: {id:"gamepad",label:"Game controller",href:"/search?category=gaming-entertainment",actionOn:"Release buttons",actionOff:"Press buttons",description:"Press the controls and view the controller from every angle.",startsActive:false},
  cycle: {id:"cycle",label:"Campus bicycle",href:"/search?category=vehicles",actionOn:"Straighten handlebars",actionOff:"Turn handlebars",description:"Turn the front wheel and inspect the frame.",startsActive:false},
  chair: {id:"chair",label:"Study chair",href:"/search?category=furniture-hostel",actionOn:"Lower the chair",actionOff:"Raise the chair",description:"Adjust the seat and examine the upholstery.",startsActive:false},
  room: {id:"room",label:"Student room",href:"/housing",actionOn:"Switch room light off",actionOff:"Switch room light on",description:"Rotate a cutaway room with a bed, desk, wardrobe and window.",startsActive:true},
  roommates: {id:"roommates",label:"Shared student room",href:"/roommates",actionOn:"Switch room light off",actionOff:"Switch room light on",description:"Explore a two-bed shared room and switch its light on or off.",startsActive:true},
  ticket: {id:"ticket",label:"Ticket wallet",href:"/travel/search",actionOn:"Close ticket wallet",actionOff:"Open ticket wallet",description:"Open the wallet to reveal illustrative tickets; no valid ticket data.",startsActive:true},
  train: {id:"train",label:"Train",href:"/travel/train",actionOn:"Close carriage door",actionOff:"Open carriage door",description:"Inspect a miniature train carriage and slide its door.",startsActive:false},
  news: {id:"news",label:"Campus newspaper",href:"/lpu-news",actionOn:"Fold newspaper",actionOff:"Unfold newspaper",description:"Unfold an illustrated newspaper; headlines are not actual news.",startsActive:true},
  toolkit: {id:"toolkit",label:"Service toolkit",href:"/search?listingType=SERVICE",actionOn:"Close toolkit",actionOff:"Open toolkit",description:"Open a miniature toolbox and inspect the tools.",startsActive:true},
  exchange: {id:"exchange",label:"Exchange parcels",href:"/search?exchange=true",actionOn:"Reset parcel positions",actionOff:"Swap parcels",description:"Swap two parcels to explore the exchange concept.",startsActive:false},
  profile: {id:"profile",label:"Student profile card",href:"/profile",actionOn:"Hide sample details",actionOff:"Reveal sample details",description:"Flip a fictional profile card; no personal details are used.",startsActive:false},
  chat: {id:"chat",label:"Message cards",href:"/chat",actionOn:"Collapse cards",actionOff:"Expand cards",description:"Separate two illustrated chat cards. No real messages are shown.",startsActive:true},
  shield: {id:"shield",label:"Safety shield",href:"/safety",actionOn:"Hide check mark",actionOff:"Reveal check mark",description:"Reveal the safety symbol; this is not a verification claim.",startsActive:true},
  request: {id:"request",label:"Request notebook",href:"/requests",actionOn:"Close notebook",actionOff:"Open notebook",description:"Open the notebook and inspect its stationery details.",startsActive:true},
  compare: {id:"compare",label:"Comparison stand",href:"/compare",actionOn:"Level the stand",actionOff:"Tilt the stand",description:"Tilt the miniature comparison stand to inspect both sides.",startsActive:false},
  shirt: {id:"shirt",label:"Campus clothing",href:"/search?category=fashion",actionOn:"Fold clothing",actionOff:"Unfold clothing",description:"Explore a folded fabric model and its layered texture.",startsActive:false},
};

export type ObjectCollection = "home" | "market" | "rentals" | "exchange" | "housing" | "roommates" | "tickets" | "news" | "services" | "account" | "chat" | "safety" | "requests" | "compare" | "books" | "electronics" | "mobiles" | "gaming" | "vehicles" | "fashion" | "furniture" | "accessories";
const GROUPS: Record<ObjectCollection, ObjectId[]> = {
  home:["box","laptop","lamp","books","phone","headphones","cycle","chair"],
  market:["phone","laptop","books","headphones","gamepad","cycle","chair","shirt","box"],
  rentals:["laptop","cycle","chair","lamp","headphones"], exchange:["exchange","box","books","phone"],
  housing:["room","chair","lamp"],roommates:["roommates","room","chair"],
  tickets:["ticket","train"],news:["news","books"],services:["toolkit","laptop","lamp"],
  account:["profile","box","shield"],chat:["chat","profile"],safety:["shield","profile"],
  requests:["request","books","box"],compare:["compare","phone","laptop"],
  books:["books","request"],electronics:["laptop","lamp","phone"],mobiles:["phone","headphones"],
  gaming:["gamepad","headphones","laptop"],vehicles:["cycle"],fashion:["shirt"],furniture:["chair","lamp","room"],accessories:["headphones","phone"]
};
export const collectionObjects=(group:ObjectCollection)=>GROUPS[group].map(id=>CATALOG[id]);
export function collectionForRoute(path:string, query = ""): ObjectCollection {
  const p = new URLSearchParams(query);
  if(path==="/") return "home";
  if(path.startsWith("/housing") || path.startsWith("/campus-living")) return "housing";
  if(path.startsWith("/roommates")) return "roommates";
  if(path.startsWith("/rent") || p.get("listingType")==="RENT") return "rentals";
  if(path.startsWith("/travel")) return "tickets";
  if(path.startsWith("/lpu-news")) return "news";
  if(path.startsWith("/chat") || path.startsWith("/notifications")) return "chat";
  if(path.startsWith("/compare")) return "compare";
  if(path.startsWith("/requests")) return "requests";
  if(path.startsWith("/safety")||path.startsWith("/terms")||path.startsWith("/privacy")||path.startsWith("/faq")||path.startsWith("/admin")) return "safety";
  if(path.startsWith("/profile")||path.startsWith("/settings")||path.startsWith("/login")||path.startsWith("/complete-profile")) return "account";
  if(path.startsWith("/sell") || path.startsWith("/product/edit")) { const type=(p.get("type")||p.get("listingType")||"").toUpperCase(); return type==="RENT"?"rentals":type==="SERVICE"?"services":type==="EXCHANGE"?"exchange":"home"; }
  if(p.get("exchange")==="true") return "exchange";
  if(p.get("listingType")==="SERVICE") return "services";
  const slug=p.get("category") || path.split("/")[2];
  const cats:Record<string,ObjectCollection>={"mobiles-gadgets":"mobiles","computers-laptops":"electronics","electronics-appliances":"electronics","books-sports-hobbies":"books","vehicles":"vehicles","fashion":"fashion","furniture-hostel":"furniture","gaming-entertainment":"gaming","services":"services","accessories":"accessories","tickets-events":"tickets"};
  return cats[slug] || "market";
}
export function objectLink(spec:ObjectSpec,campus:string) {
  if(!spec.href.startsWith("/search")) return spec.href;
  return spec.href + (spec.href.includes("?")?"&":"?") + "campus="+encodeURIComponent(campus);
}
