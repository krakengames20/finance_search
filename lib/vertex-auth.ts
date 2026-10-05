import {MODEL} from "./research-core";
type ServiceAccount={type:string,project_id:string,client_email:string,private_key:string,private_key_id?:string};
export type VertexEnv={GCP_SERVICE_ACCOUNT_JSON?:string,GCP_VERTEX_PROJECT_ID?:string,GCP_AGENT_PLATFORM_API_KEY?:string};
export function vertexConfig(values:VertexEnv){
 let account:ServiceAccount|null=null;
 if(values.GCP_SERVICE_ACCOUNT_JSON){try{account=JSON.parse(values.GCP_SERVICE_ACCOUNT_JSON) as ServiceAccount}catch{}}
 const valid=!!account&&account.type==="service_account"&&/^[^\s@]+@[^\s@]+\.iam\.gserviceaccount\.com$/.test(account.client_email||"")&&account.private_key?.includes("-----BEGIN PRIVATE KEY-----");
 const project=values.GCP_VERTEX_PROJECT_ID||account?.project_id||"";
 const mode=valid?"service-account":values.GCP_AGENT_PLATFORM_API_KEY?"account-bound-key":"missing";
 let reason="";
 if(mode==="missing")reason="Add GCP_AGENT_PLATFORM_API_KEY as a Site secret and GCP_VERTEX_PROJECT_ID as an environment variable. A service-account JSON credential is also supported.";
 else if(!/^[a-z][a-z0-9-]{4,61}[a-z0-9]$|^\d{6,}$/.test(project))reason="Set GCP_VERTEX_PROJECT_ID to your Google Cloud project ID.";
 return {account:valid?account:null,project,mode,ready:!reason,reason};
}
export function vertexStatus(values:VertexEnv){const c=vertexConfig(values);return {provider:"Vertex AI",model:MODEL,configured:c.ready,authentication:c.mode,project:c.project,status:c.ready?"Gemini 3.8 Flash · serverless":"Setup required",reason:c.reason,hosting:"Serverless pay-as-you-go; no dedicated endpoint",fallback:false};}

const base64url=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
const encode=(value:unknown)=>base64url(new TextEncoder().encode(JSON.stringify(value)));
let cachedToken:{identity:string,token:string,expires:number}|null=null;
export async function vertexAuthorization(values:VertexEnv,fetcher:typeof fetch=fetch){
 const c=vertexConfig(values);if(!c.ready)throw Error(c.reason);
 if(c.mode==="account-bound-key")return {headers:{"x-goog-api-key":values.GCP_AGENT_PLATFORM_API_KEY!} as Record<string,string>,project:c.project};
 if(!c.account)throw Error("The selected service-account credential is incomplete.");
 const a=c.account,identity=`${a.client_email}:${a.private_key_id||""}:${a.private_key}`;
 if(cachedToken?.identity===identity&&cachedToken.expires>Date.now()+60000)return {headers:{Authorization:`Bearer ${cachedToken.token}`} as Record<string,string>,project:c.project};
 const issued=Math.floor(Date.now()/1000),unsigned=`${encode({alg:"RS256",typ:"JWT",kid:a.private_key_id})}.${encode({iss:a.client_email,scope:"https://www.googleapis.com/auth/cloud-platform",aud:"https://oauth2.googleapis.com/token",iat:issued,exp:issued+3600})}`;
 try{
  const pem=a.private_key.replace(/-----[^-]+-----|\s/g,"");
  const key=await crypto.subtle.importKey("pkcs8",Uint8Array.from(atob(pem),x=>x.charCodeAt(0)),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
  const signature=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(unsigned));
  const response=await fetcher("https://oauth2.googleapis.com/token",{method:"POST",redirect:"manual",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion:`${unsigned}.${base64url(new Uint8Array(signature))}`}),signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error(`Vertex authentication returned HTTP ${response.status}. Check the service account and its permissions.`);
  const body=await response.json() as {access_token?:string,expires_in?:number};if(!body.access_token)throw Error("Vertex authentication returned no access token.");
  cachedToken={identity,token:body.access_token,expires:Date.now()+Math.min(3600,body.expires_in||3600)*1000};return {headers:{Authorization:`Bearer ${body.access_token}`} as Record<string,string>,project:c.project};
 }catch(e){if(e instanceof Error&&e.message.startsWith("Vertex authentication"))throw e;throw Error("Vertex authentication failed. Check the service account secret; no research request was sent.")}
}
export async function vertexError(response:Response,headers:Record<string,string>){
 let detail="";
 try{const body=await response.json() as {error?:{message?:string,status?:string}};detail=body.error?.message||body.error?.status||""}catch{}
 for(const secret of Object.values(headers)){detail=detail.replaceAll(secret,"[redacted]");if(secret.startsWith("Bearer "))detail=detail.replaceAll(secret.slice(7),"[redacted]")}
 detail=detail.replace(/AIza[\w-]+/g,"[redacted]").replace(/ya29\.[\w.-]+/g,"[redacted]").slice(0,600);
 const hint=response.status>=500?" The inference endpoint or its network path is unavailable; this response does not establish an authentication problem.":response.status===401||response.status===403?" Check the credential and its permission to access this specific endpoint.":" The provider returned no further error details.";
 return `Vertex Gemini returned HTTP ${response.status}.${detail?` ${detail}`:hint}`;
}

