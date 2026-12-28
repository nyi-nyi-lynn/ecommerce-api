import { ProductDetailClient } from "@/components/catalog/product-detail-client";
export default async function ProductDetailPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return <ProductDetailClient slug={slug}/>;}
