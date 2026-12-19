import VisualMarketplace from "@/components/marketplace/VisualMarketplace";
import {resolveBanners} from "@/lib/partners/resolve-banners";
export default function PublicLayout({children}:{children:React.ReactNode}){
  const reservedPhotos=resolveBanners("transport").map(({photo})=>photo.url);
  return <>{children}<VisualMarketplace page="transport" reservedPhotos={reservedPhotos}/></>;
}
