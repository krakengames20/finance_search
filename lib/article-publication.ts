import {z} from "zod";
// Date-only precision stays date-only. A clock time is accepted only with an explicit zone.
export function publicationDate(value:unknown):string|null{
 if(typeof value!=="string")return null;const s=value.trim(),day=s.slice(0,10);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return null;
 const d=new Date(`${day}T00:00:00Z`);if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==day)return null;
 if(s===day)return s;
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(s)||!Number.isFinite(Date.parse(s)))return null;
 return s;
}
export const publicationSchema=z.object({publishedAt:z.string().nullable().refine(v=>v===null||publicationDate(v)!==null,"Use YYYY-MM-DD, or ISO timestamp with timezone, or null."),evidence:z.string().max(350)});
export function publicationMetadata(html:string){
 const clean=(s:string)=>s.replaceAll("&quot;",'"').replaceAll("&amp;","&");
 for(const tag of html.match(/<meta\b[^>]*>/gi)||[]){const attrs=Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/g)].map(m=>[m[1].toLowerCase(),clean(m[3])]));const key=attrs.property||attrs.name;if(!["article:published_time","datePublished","pubdate","publishdate"].includes(key))continue;const date=publicationDate(attrs.content);if(date)return {date,note:`Publisher page metadata: ${key} = ${date}`}}
 function walk(value:unknown,depth=0):string|null{if(depth>7||!value||typeof value!=="object")return null;if(Array.isArray(value)){for(const item of value){const found=walk(item,depth+1);if(found)return found}return null}const v=value as Record<string,unknown>,type=Array.isArray(v["@type"])?v["@type"]:[v["@type"]];if(type.some(t=>typeof t==="string"&&/^(?:NewsArticle|Article|Report|ScholarlyArticle|BlogPosting)$/.test(t))){const date=publicationDate(v.datePublished);if(date)return date}return walk(v["@graph"],depth+1)}
 for(const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{const date=walk(JSON.parse(match[1]));if(date)return {date,note:`Publisher article metadata: datePublished = ${date}`}}catch{}}
 return null;
}
