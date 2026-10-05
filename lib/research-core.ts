// Pure, deterministic controls; no model is allowed to alter these policies.
export const POLICY = {dailyCap:3, timezone:"Asia/Shanghai", searchesPerBranch:3, documentsPerBranch:5, maxDepth:2, noveltyStop:2, cooldownHours:48, maxArticlesPerRun:8, maxSearchesPerRun:3} as const;
export const MODEL="gemini-3.8-flash";
// Global Standard PayGo text prices. The published introductory rate ends on 2027-01-01 UTC.
export function modelPricing(at=new Date()){
 const introductory=at<new Date("2027-01-01T00:00:00Z");
 return {inputPerMillion:introductory?.75:1.5,cachedInputPerMillion:introductory?.075:.15,outputPerMillion:introductory?3.75:7.5,safetyFactor:1.25,verified:"2026-09-29",introductory,rateChangeDate:"2027-01-01",source:"https://cloud.google.com/gemini-enterprise-agent-platform/generative-ai/pricing"};
}
export function budgetDay(date=new Date()){return new Intl.DateTimeFormat("en-CA",{timeZone:POLICY.timezone,year:"numeric",month:"2-digit",day:"2-digit"}).format(date)}
export function canonicalUrl(value:string){const u=new URL(value);u.hash="";for(const k of [...u.searchParams.keys()])if(/^(utm_|fbclid$|gclid$|mc_cid$|mc_eid$)/i.test(k))u.searchParams.delete(k);u.searchParams.sort();return u.toString()}
export function normalized(s:string){return s.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu," ").trim()}
export function words(s:string){return new Set(normalized(s).split(" ").filter(w=>w.length>2))}
export function similarity(a:string,b:string){const x=words(a),y=words(b);let common=0;for(const w of x)if(y.has(w))common++;return common/Math.max(1,x.size+y.size-common)}
export async function hash(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(normalized(s))))).map(b=>b.toString(16).padStart(2,"0")).join("")}
export function fingerprint(s:string){const tokens=normalized(s).split(" ");const weights=Array(64).fill(0);for(let i=0;i<tokens.length-2;i++){let h=14695981039346656037n;for(const c of tokens.slice(i,i+3).join(" ")){h^=BigInt(c.charCodeAt(0));h=BigInt.asUintN(64,h*1099511628211n)}for(let b=0;b<64;b++)weights[b]+=(h&(1n<<BigInt(b)))?1:-1}let bits=0n;weights.forEach((w,b)=>{if(w>0)bits|=1n<<BigInt(b)});return bits.toString(16).padStart(16,"0")}
export function hamming(a:string,b:string){if(!a||!b)return 64;let x=BigInt("0x"+a)^BigInt("0x"+b),n=0;while(x){n++;x&=x-1n}return n}
export function reservation(prompt:string,maxOutput:number,at=new Date()){const PRICING=modelPricing(at);const inputBound=new TextEncoder().encode(prompt).length+1024;return Math.ceil((inputBound*PRICING.inputPerMillion+maxOutput*PRICING.outputPerMillion)*PRICING.safetyFactor)/1e6}
export function evidenceStrength(origins:number){return Math.round(100*(1-Math.exp(-origins/3)))}
export function researchPriority(impact:number,uncertainty:number,novelty:number,repeats:number){return Math.round(impact*uncertainty*Math.max(.2,novelty)/(1+repeats)*10)/10}

export function inferenceCost(input:number,output:number,cached:number,at=new Date()){
 const PRICING=modelPricing(at);
 const hit=Math.max(0,Math.min(input,cached));
 return ((input-hit)*PRICING.inputPerMillion+hit*PRICING.cachedInputPerMillion+output*PRICING.outputPerMillion)/1e6;
}
