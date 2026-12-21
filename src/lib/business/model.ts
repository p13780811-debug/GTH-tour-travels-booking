export const desks = {
  estate: {
    name: "Mumbai Property", scope: "Mumbai & MMR", price: 499,
    pitch: "Track your own inventory, paperwork and follow-ups in one private register.",
    title: "Unit reference", place: "Mumbai locality", date: "Next follow-up", amount: "Asking amount",
    steps: ["Draft", "Documents due", "Reviewed", "Closed"],
    link: "/real-estate/tools", action: "Property tools",
  },
  tender: {
    name: "Tender", scope: "Worldwide", price: 299,
    pitch: "Track tender references, submission deadlines and bid values across markets.",
    title: "Tender reference", place: "Country or authority", date: "Submission deadline", amount: "Bid value",
    steps: ["Shortlisted", "Preparing", "Submitted", "Closed"],
    link: "/tender", action: "Find tenders",
  },
  travel: {
    name: "Travel", scope: "Worldwide", price: 499,
    pitch: "Prepare trip quotations and follow each itinerary from draft to confirmation.",
    title: "Itinerary reference", place: "Destination", date: "Quote follow-up", amount: "Rate per traveller",
    steps: ["Planning", "Quoted", "Confirmed", "Closed"],
    link: "/travel", action: "Explore travel",
  },
} as const;
export type Desk = keyof typeof desks;
export const keys = Object.keys(desks) as Desk[];
export type Entry = {
  id: string; desk: Desk; title: string; place: string; due: string; amount: number;
  units: number; currency: string; step: number; notes: string; version: number;
};
export type Order = {
  id: string; desk: Desk; status: "requested"|"invoiced"|"paid"|"cancelled"|"revoked";
  price_inr: number; invoice: string|null; expires_at: string|null; email?: string;
};
export type Snapshot = {entries: Entry[]; orders: Order[]; admin: boolean; queue: Order[]};
export function total(item:Entry) {
  return Math.round(item.amount * 100) * item.units / 100;
}
export function active(order: Order, now=Date.now()) {
  return order.status==="paid" && !!order.expires_at && Date.parse(order.expires_at)>now;
}
export function exportRows(rows:Entry[], desk:Desk) {
  const d=desks[desk];
  const data = [[d.title,d.place,d.date,"Stage","Currency",d.amount,"Quantity","Total","Notes"],
    ...rows.filter(x=>x.desk===desk).map(x=>[x.title,x.place,x.due,d.steps[x.step],x.currency,x.amount,x.units,total(x),x.notes])];
  return data.map(row=>row.map(value=>{
    const s=String(value);
    return '"' + (/^\s*[=+@-]/.test(s)?"'":"") + s.replaceAll('"','""') + '"';
  }).join(",")).join("\r\n");
}
