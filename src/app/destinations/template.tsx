import VisualMarketplace from "@/components/marketplace/VisualMarketplace";
export default function PublicLayout({children}:{children:React.ReactNode}){
  return <>{children}<VisualMarketplace page="destinations"/></>;
}
