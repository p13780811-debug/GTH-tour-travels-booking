import VisualMarketplace from "@/components/marketplace/VisualMarketplace";
export default function PropertyTemplate({children}:{children:React.ReactNode}){
  return <>{children}<VisualMarketplace page="real-estate"/></>;
}
