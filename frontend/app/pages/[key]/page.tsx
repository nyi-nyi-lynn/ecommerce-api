import PublicCmsPage from "@/components/cms/public-cms-page";
export default async function CmsRoute({params}:{params:Promise<{key:string}>}){const {key}=await params;return <PublicCmsPage pageKey={key}/>;}
