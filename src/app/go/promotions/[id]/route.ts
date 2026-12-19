import { campaignActive, bannerCampaigns, isPlacement, safeBannerTarget, promotionDestination } from "@/lib/partners/spotlight";

export const dynamic = "force-dynamic";
const headers = {"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer"};
export async function GET(request: Request, context: {params: Promise<{id:string}>}) {
  const {id} = await context.params;
  const query = new URL(request.url).searchParams;
  const placement = query.get("placement") ?? "";
  if (query.size !== 1 || !isPlacement(placement)) return new Response(null,{status:400,headers});
  const campaign = bannerCampaigns(placement).find(c => c.id === id);
  if (!campaign || !campaignActive(campaign,Date.now())) return new Response(null,{status:404,headers});
  const target = promotionDestination(campaign.id,placement);
  if (!target || !safeBannerTarget(campaign.id,target)) return new Response(null,{status:404,headers});
  return new Response(null,{status:307,headers:{...headers,Location:target}});
}
