import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const origin = "https://britainasks.org.uk";
const repo = "DaveW22/keep-councils-accountable";
const headers = { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json", "Cache-Control": "no-store", "Vary": "Origin" };
const reply = (status: number, data: unknown) => new Response(JSON.stringify(data), { status, headers });
const esc = (value: unknown) => String(value??"").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const jsonScript = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");
type PublicTemplate = {id:string;slug:string;title:string;category:string;summary:string;scope:string;credit:string;subject:string;body:string;topics:string[];keywords:string[];lookupCouncil:boolean;resourcePath:string};
function page(t: PublicTemplate) {
 const url=origin+"/"+t.resourcePath, title=t.title+" | Britain Asks";
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(t.summary)}"><meta name="robots" content="index,follow"><link rel="canonical" href="${esc(url)}"><link rel="icon" href="/favicon.ico"><link rel="stylesheet" href="/styles.css"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(t.summary)}"><meta property="og:url" content="${esc(url)}"><meta property="og:site_name" content="Britain Asks"><meta property="og:image" content="${origin}/assets/social-template.jpg"><script type="application/ld+json">${jsonScript({"@context":"https://schema.org","@type":"WebPage",name:title,description:t.summary,url,isPartOf:{"@type":"WebSite",name:"Britain Asks",url:origin}})}</script></head><body><a class="skip" href="#main">Skip to content</a><header class="topbar"><div class="container topbar-inner"><a class="brand" href="/"><img src="/assets/brand-wordmark.png" width="235" height="38" alt="Britain Asks"></a><nav aria-label="Main navigation"><a href="/#requests">Templates</a><a href="/request-builder/">Create a request</a><a href="/submit-template/">Submit a template</a></nav></div></header><main id="main" class="container section"><a class="back-link" href="/#requests">← All templates</a><p class="eyebrow">${esc(t.category)}</p><h1>${esc(t.title)}</h1><p>${esc(t.summary)}</p><p>${esc(t.scope)}${t.credit?" · "+esc(t.credit):""}</p><a class="primary" href="/?template=${encodeURIComponent(t.id)}#builder">Personalise this template →</a><section class="panel" style="margin-top:24px"><h2>Original template wording</h2><p><strong>Subject:</strong> ${esc(t.subject)}</p><div style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(t.body)}</div></section><p class="hint">Review the wording and applicable law before sending. Replace all remaining placeholders. Requests are sent through your own email app; Britain Asks does not collect your request details.</p><a href="/guides/make-an-foi-request/">Read our FOI guide →</a></main><footer><div class="container footer-bottom"><span>© Britain Asks · Independent and non-partisan</span><a href="/">Home</a></div></footer></body></html>`;
}
function card(t:PublicTemplate) {
 return `<article class="category-card"><div class="category-card-inner"><p class="category-name">${esc(t.category)}</p><h3>${esc(t.title)}</h3><p>${esc(t.summary)}</p><div class="topics">${t.topics.map(x=>'<span class="topic">'+esc(x)+'</span>').join('')}</div><div class="card-footer"><a class="primary" href="/?template=${encodeURIComponent(t.id)}#builder">Use this template →</a><span class="scope">${esc(t.scope)}</span></div><a class="resource-detail" href="/${esc(t.resourcePath)}">Read the full template →</a></div></article>`;
}
function publicRow(r:any):PublicTemplate {
 if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(r.slug)||r.slug.length>80)throw Error("Invalid template URL slug.");
 const txt=(v:any,max:number)=>{if(typeof v!=="string"||v.length>max)throw Error("Invalid content.");return v};
 const tags=(v:any,max:number)=>{if(!Array.isArray(v)||v.length>max)throw Error("Too many tags.");return v.map(x=>txt(x,80))};
 const result={id:"community-"+r.id,slug:r.slug,title:txt(r.title,150),category:txt(r.category,80),summary:txt(r.summary,500),scope:txt(r.scope,100),credit:txt(r.credit,200),subject:txt(r.subject,250),body:txt(r.body,30000),topics:tags(r.topics,12),keywords:tags(r.keywords,30),lookupCouncil:r.lookup_council===true,resourcePath:"templates/community/"+r.slug+"/"};
 if(!result.title.trim()||!result.summary.trim()||!result.body.trim()||!result.subject.trim()||!result.scope.trim())throw Error("Title, description, scope, subject and message are required.");
 if(!result.body.includes("[Your Name Here]")||!["[Council Name Here]","[Authority Name Here]","[Organisation Name Here]"].some(x=>result.body.includes(x)))throw Error("Use standard authority and sender placeholders in the email body.");
 return result;
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST"||req.headers.get("Origin")!==origin)return reply(403,{error:"Request not permitted."});
 const bearer=req.headers.get("Authorization");
 if(!bearer?.startsWith("Bearer "))return reply(401,{error:"Sign in again."});
 const api=Deno.env.get("SUPABASE_URL"), anon=Deno.env.get("SUPABASE_ANON_KEY");
 if(!api||!anon)return reply(503,{error:"Backend configuration incomplete."});
 const authHeaders={apikey:anon,Authorization:bearer,"Content-Type":"application/json"};
 try{
  const userResponse=await fetch(api+"/auth/v1/user",{headers:authHeaders});if(!userResponse.ok)return reply(401,{error:"Sign in again."});
  const user=await userResponse.json();
  const membership=await fetch(api+"/rest/v1/cms_admins?select=user_id&user_id=eq."+encodeURIComponent(user.id),{headers:authHeaders});
  if(!membership.ok||!(await membership.json()).length)return reply(403,{error:"Administrator access required."});
  const {id,updated_at,action="publish"}=await req.json();
  if(action!=="publish"&&action!=="unpublish")return reply(400,{error:"Invalid publishing action."});
  const removing=action==="unpublish";
  if(typeof id!=="string"||!/^[-a-f0-9]{36}$/.test(id)||typeof updated_at!=="string")return reply(400,{error:"Invalid template reference."});
  const rows=await fetch(api+"/rest/v1/cms_templates?select=*&id=eq."+encodeURIComponent(id),{headers:authHeaders});
  if(!rows.ok)return reply(403,{error:"Multi-factor administrator access required."});
  const [record]=await rows.json();
  if(!record)return reply(403,{error:"Multi-factor administrator access required, or template not found."});
  if(record.updated_at!==updated_at)return reply(409,{error:"The draft has changed. Reload it before publishing."});
  if(!removing&&(record.status!=="approved"||!record.anonymised||!record.permission_confirmed||!record.accuracy_confirmed))return reply(400,{error:"All editorial checks and approval are required."});
  let t:PublicTemplate;try{t=removing?{id:"community-"+record.id,slug:record.slug} as PublicTemplate:publicRow(record)}catch(e){return reply(400,{error:(e as Error).message})}
  const token=Deno.env.get("GITHUB_PUBLISH_TOKEN");
  if(!token)return reply(503,{error:"GitHub publishing is not connected yet. Your approved draft remains private."});
  const gh=async(path:string,method="GET",body?:unknown)=>{
   const response=await fetch("https://api.github.com/repos/"+repo+path,{method,headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json","Content-Type":"application/json","X-GitHub-Api-Version":"2022-11-28"},body:body===undefined?undefined:JSON.stringify(body)});
   if(!response.ok){console.error("GitHub publishing operation failed",method,response.status);throw Error("GitHub publishing failed. Check repository access or retry after refreshing.");}
   return await response.json();
  };
  const ref=await gh("/git/ref/heads/main"), head=ref.object.sha;
  const parent=await gh("/git/commits/"+head);
  const read=async(path:string)=>{const data=await gh("/contents/"+path+"?ref="+head);return new TextDecoder().decode(Uint8Array.from(atob(data.content.replace(/\s/g,"")),x=>x.charCodeAt(0)))};
  const [manifest,home,sitemap]=await Promise.all([read("content/published.json"),read("index.html"),read("sitemap.xml")]);
  const published:PublicTemplate[]=JSON.parse(manifest);
  if(!Array.isArray(published))throw Error("Invalid published manifest.");
  const previous=published.find(x=>x.id===t.id);
  if(!removing&&previous&&previous.slug!==t.slug)return reply(409,{error:"A published template URL cannot be changed."});
  if(!removing&&published.some(x=>x.id!==t.id&&x.slug===t.slug))return reply(409,{error:"That public URL is already in use."});
  const next=[...published.filter(x=>x.id!==t.id),...(removing?[]:[t])].sort((a,b)=>a.title.localeCompare(b.title));
  const marker=/<!-- BA:PUBLIC_TEMPLATES_START -->[\s\S]*?<!-- BA:PUBLIC_TEMPLATES_END -->/;
  if(!marker.test(home)||!sitemap.includes("</urlset>"))throw Error("Site publishing markers are missing.");
  const newHome=home.replace(marker,()=>`<!-- BA:PUBLIC_TEMPLATES_START -->${next.map(card).join("")}<!-- BA:PUBLIC_TEMPLATES_END -->`);
  const newSitemap=sitemap.replace(/\s*<url><loc>https:\/\/britainasks\.org\.uk\/templates\/community\/[^<]+<\/loc><\/url>/g,"").replace("</urlset>",()=>next.map(x=>"  <url><loc>"+origin+"/"+x.resourcePath+"</loc></url>\n").join("")+"</urlset>");
  const files:Record<string,string>={"content/published.json":JSON.stringify(next,null,2)+"\n","community.js":"window.BA_COMMUNITY_TEMPLATES = "+jsonScript(next)+";\n","index.html":newHome,"sitemap.xml":newSitemap};
  const entries: any[]=Object.entries(files).map(([path,content])=>({path,content,mode:"100644",type:"blob"}));
  if(removing&&previous){if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(previous.slug))throw Error("Invalid previous slug.");entries.push({path:"templates/community/"+previous.slug+"/index.html",mode:"100644",type:"blob",sha:null});}
  if(!removing)entries.push({path:t.resourcePath+"index.html",mode:"100644",type:"blob",content:page(t)});
  const tree=await gh("/git/trees","POST",{base_tree:parent.tree.sha,tree:entries});
  const commit=await gh("/git/commits","POST",{message:(removing?"Unpublish Britain Asks template: ":"Publish reviewed Britain Asks template: ")+t.slug,tree:tree.sha,parents:[head]});
  // Non-force update rejects divergent concurrent changes.
  await gh("/git/refs/heads/main","PATCH",{sha:commit.sha,force:false});
  const mark=await fetch(api+"/rest/v1/cms_templates?id=eq."+encodeURIComponent(id)+"&updated_at=eq."+encodeURIComponent(updated_at),{method:"PATCH",headers:{...authHeaders,Prefer:"return=representation"},body:JSON.stringify({published_at:removing?null:new Date().toISOString(),published_commit:removing?null:commit.sha})});
  const marked=mark.ok&&(await mark.json()).length===1;
  return reply(200,{commit:commit.sha,url:removing?null:origin+"/"+t.resourcePath,warning:marked?"":"The publication commit succeeded, but draft metadata was not updated. Check the public template before retrying."});
 }catch(e){console.error("Publishing request failed");return reply(500,{error:"Publishing could not be confirmed. Check GitHub and retry only if needed."})}
});
