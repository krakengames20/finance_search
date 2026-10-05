import {decodeXml,validFeedUrl} from "./radar";
import {publicationMetadata} from "./article-publication";
export async function publicFetch(url:string,limit=250000){
 let current=url;const controller=AbortSignal.timeout(10000);
 for(let i=0;i<4;i++){
  if(!validFeedUrl(current))throw Error("Only public HTTPS pages are supported.");
  const response=await fetch(current,{redirect:"manual",signal:controller,headers:{"User-Agent":"ThesisRadar/2.0 (research reader)","Accept":"text/html,application/xml,text/xml,application/rss+xml,text/plain"}});
  if(response.status>=300&&response.status<400){const next=response.headers.get("location");await response.body?.cancel();if(!next)throw Error("Source redirect has no destination.");current=new URL(next,current).toString();continue}
  if(!response.ok){await response.body?.cancel();throw Error(`Source returned HTTP ${response.status}.`)}
  if(!/text\/|xml|json/i.test(response.headers.get("content-type")||"")){await response.body?.cancel();throw Error("Source is not a readable web page.")}
  const reader=response.body?.getReader();if(!reader)return {url:current,text:""};let size=0;const decoder=new TextDecoder();let text="";
  try{while(size<limit){const {done,value}=await reader.read();if(done)break;const part=value.slice(0,limit-size);size+=part.length;text+=decoder.decode(part,{stream:true})}}finally{await reader.cancel()}
  return {url:current,text};
 }throw Error("Too many source redirects.");
}
export async function articleText(url:string){
 const r=await publicFetch(url);const html=r.text;const title=decodeXml(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||"");
 const main=html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1]||html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]||html;
 const text=decodeXml(main.replace(/<(script|style|nav|header|footer|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi," ")).slice(0,16000);
 const limited=new URL(r.url).hostname==="news.google.com"||text.length<500||/enable javascript|access denied|checking your browser|verify you are human/i.test(text.slice(0,1200));
 return {text:limited?"":text,title,url:r.url,publication:publicationMetadata(html),basis:limited?"Title / excerpt only; full source unavailable":"Retrieved page excerpt (up to 16,000 characters; may be incomplete)"};
}
