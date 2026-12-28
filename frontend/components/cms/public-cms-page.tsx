"use client";
import Link from "next/link";
import {useEffect,useState,type ReactNode} from "react";
import {api} from "@/lib/api-client";
import {StorefrontHeader} from "@/components/storefront-header";
type CmsItem={position:number;content:unknown};
type CmsSection={key:string;type:string;position:number;content:unknown;imageUrl?:string|null;items?:CmsItem[]};
type CmsPageData={key:string;title:string;seoTitle?:string|null;seoDescription?:string|null;ogImageUrl?:string|null;sections:CmsSection[]};
function renderValue(value:unknown):ReactNode{
 if(value===null||value===undefined||typeof value==="boolean")return null;
 if(typeof value==="string"||typeof value==="number")return <p>{String(value)}</p>;
 if(Array.isArray(value))return <div className="cms-render-list">{value.map((v,i)=><div key={i}>{renderValue(v)}</div>)}</div>;
 if(typeof value==="object")return <div className="cms-render-object">{Object.entries(value as Record<string,unknown>).filter(([k])=>!["image","imageUrl","url","href"].includes(k.toLowerCase())).map(([k,v])=><div key={k}><strong>{k.replace(/([A-Z])/g," $1").replace(/^./,s=>s.toUpperCase())}</strong>{renderValue(v)}</div>)}</div>;
 return null;
}
export default function PublicCmsPage({pageKey}:{pageKey:string}){
 const [page,setPage]=useState<CmsPageData|null>(null);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 useEffect(()=>{let active=true;api.get<CmsPageData>("/cms/pages/"+encodeURIComponent(pageKey)).then(v=>{if(active)setPage(v)}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Unable to load this page")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[pageKey]);
 return <main className="catalog-page"><StorefrontHeader/><div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><span>{page?.title??"Store information"}</span></div>{loading?<p className="catalog-empty">Loading page…</p>:error||!page?<section className="order-not-found"><p className="eyebrow">PAGE UNAVAILABLE</p><h1>We couldn't find this page.</h1><p>{error||"This page may not be published."}</p><Link href="/">Back to home</Link></section>:<article className="cms-public-page"><p className="eyebrow">NORTHSTAR JOURNAL</p><h1>{page.title}</h1>{page.sections.map(section=><section className="cms-public-section" key={section.key}>{section.imageUrl&&<img alt="" src={section.imageUrl}/>}<h2>{section.key.replace(/[-_]/g," ")}</h2>{renderValue(section.content)}{section.items?.map(item=><div className="cms-public-item" key={item.position}>{renderValue(item.content)}</div>)}</section>)}</article>}</main>;
}
