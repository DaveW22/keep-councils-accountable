
'use strict';
const analyticsConfig={"url":"https://dgpluyobqabwhtyauhkw.supabase.co","key":"sb_publishable_6wt8M3sYay17ChcCxwa4ig_lb-2VnYv"};
const analyticsEvents=new Set(['page_view','template_select','template_copy','email_draft','search_found','search_empty']);
function analyticsEvent(event,topic='general'){if(!analyticsEvents.has(event)||navigator.globalPrivacyControl===true||navigator.doNotTrack==='1')return;fetch(analyticsConfig.url+'/rest/v1/ba_analytics_events',{method:'POST',headers:{apikey:analyticsConfig.key,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({event,topic}),credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});}
function analyticsTopic(q){const terms=[['council_tax',/\bcouncil tax\b/i],['cctv',/\bcctv\b/i],['roads',/\b(potholes?|road repairs?)\b/i],['health',/\b(medical records|health records)\b/i],['employment',/\b(employer|employment|workplace)\b/i],['education',/\b(school|education)\b/i],['policing',/\bpolice\b/i],['sar',/\b(sar|subject access request)\b/i],['foi',/\b(foi|freedom of information)\b/i]];return terms.find(([,pattern])=>pattern.test(q))?.[0]||'unclassified';}
analyticsEvent('page_view');
const $=id=>document.getElementById(id);
const council=$('council'),sender=$('sender'),recipient=$('recipient'),body=$('body'),subject=$('subject'),postcode=$('postcode');
const templates=[...window.KCA_TEMPLATES,...(window.BA_COMMUNITY_TEMPLATES||[])];
const contactDirectory=window.KCA_CONTACTS;
let current=templates[0], template=current.body, originalSubject=current.subject;
let initialised=false;
const searchInput=$('template-search'), filter=$('category-filter');
let categories=[...new Set(templates.map(t=>t.category))].sort();
for(const name of categories){const option=document.createElement('option');option.value=name;option.textContent=name;filter.append(option);}
const searchAliases=[['sar','subject access request'],['foi','freedom of information'],['cctv','camera footage'],['potholes','pothole'],['medical records','health records'],['council tax','council spending']];
function searchVariants(value){const q=normalize(value);const variants=[q];for(const [a,b] of searchAliases){if(q===a)variants.push(b);if(q===b)variants.push(a);}return variants;}
function nearWord(a,b){if(a.length<5||Math.abs(a.length-b.length)>1)return false;let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;}else{if(++d>1)return false;if(a.length>=b.length)i++;if(b.length>=a.length)j++;}}return d+(a.length-i)+(b.length-j)<=1;}
function searchScore(t,query){if(!query.trim())return 1;const title=normalize(t.title),topics=normalize((t.topics||[]).join(' ')),keywords=normalize((t.keywords||[]).join(' ')),category=normalize(t.category),summary=normalize([t.summary,t.scope,'freedom of information foi request template'].join(' '));const hay=[title,topics,keywords,category,summary].join(' '),words=hay.split(' ');let best=0;for(const q of searchVariants(query)){const terms=q.split(' ').filter(Boolean);if(!terms.length)continue;let score=0;for(const term of terms){const n=title.includes(term)?12:topics.includes(term)?9:keywords.includes(term)?7:category.includes(term)?5:summary.includes(term)?3:words.some(w=>nearWord(term,w))?1:0;if(!n){score=0;break;}score+=n;}if(score){score+=title===q?50:title.includes(q)?25:topics.includes(q)?15:0;best=Math.max(best,score);}}return best;}
function matches(t,query){return searchScore(t,query)>0;}
function renderCategories(){
 const grid=$('category-list');grid.replaceChildren();
 const query=searchInput.value.trim(),previous=filter.value;
 const matching=templates.map(t=>({t,score:searchScore(t,query)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).map(x=>x.t);
 const counts=new Map();for(const t of matching)counts.set(t.category,(counts.get(t.category)||0)+1);
 const all=new Option('All categories ('+matching.length+')','');
 filter.replaceChildren(all,...[...counts.keys()].sort().map(name=>new Option(name+' ('+counts.get(name)+')',name)));
 filter.value=counts.has(previous)?previous:'';
 const category=filter.value;
 const results=matching.filter(t=>!category||t.category===category);
 $('search-results').textContent=results.length+' '+(results.length===1?'template':'templates')+(query||category?' found':' available');
 $('clear-search').hidden=!query&&!category;
 $('empty-results').hidden=results.length!==0;
 for(const t of results){
  const card=document.createElement('article');card.className='category-card';
  const content=document.createElement('div');content.className='category-card-inner';
  const label=document.createElement('p');label.className='category-name';label.textContent=t.category;
  const h=document.createElement('h3');h.textContent=t.title;
  const desc=document.createElement('p');desc.textContent=t.summary;
  const topics=document.createElement('div');topics.className='topics';
  for(const topic of t.topics||[]){const tag=document.createElement('span');tag.className='topic';tag.textContent=topic;topics.append(tag)}
  const footer=document.createElement('div');footer.className='card-footer';
  const button=document.createElement('button');button.type='button';button.className='primary';button.textContent='Use this template →';button.setAttribute('aria-label','Use template: '+t.title);
  button.addEventListener('click',()=>openTemplate(t.id));
  const scope=document.createElement('span');scope.className='scope';scope.textContent=t.scope||'';
  footer.append(button,scope);content.append(label,h,desc,topics,footer);if(t.id==='council-tax'||t.resourcePath){const detail=document.createElement('a');detail.href=t.resourcePath||'templates/council-tax-foi/';detail.className='resource-detail';detail.textContent='Read the full template and guidance →';content.append(detail);}card.append(content);grid.append(card);
 }
}
function personalisedBody(){
 return template.replaceAll('[Council Name Here]',()=>council.value.trim()||'[Council Name Here]').replaceAll('[Authority Name Here]',()=>council.value.trim()||'[Authority Name Here]').replaceAll('[Organisation Name Here]',()=>council.value.trim()||'[Organisation Name Here]').replaceAll('[Your Name Here]',()=>sender.value.trim()||'[Your Name Here]');
}
function selectTemplate(id){
 const next=templates.find(t=>t.id===id);if(!next)return false;
 if(initialised&&current.id===id)return true;
 if(initialised&&((body.value!==personalisedBody())||subject.value!==originalSubject)&&!confirm('Switch templates? Your existing message edits will be lost.'))return false;
 current=next;template=current.body;originalSubject=current.subject;subject.value=originalSubject;
 $('builder-title').textContent=current.title;$('template-credit').textContent=[current.credit,current.scope].filter(Boolean).join(' · ');
 const isCouncil=current.lookupCouncil!==false;
 document.querySelector('.lookup').hidden=!isCouncil;
 document.querySelector('label[for="council"]').textContent=current.authorityLabel||(isCouncil?'Full council name':'Public authority or organisation name');
 council.placeholder=isCouncil?'Enter or find your council':'Enter the full public authority name';
 const recipientLabel=document.querySelector('label[for="recipient"]');recipientLabel.firstChild.nodeValue=isCouncil?'Council FOI email ':'FOI email ';
 $('template-notice').hidden=current.id!=='council-tax';
 if(initialised){council.value='';recipient.value='';hideContact();$('lookup-status').textContent=''}
 personalise();initialised=true;return true;
}
function openTemplate(id,{navigate=true}={}){
 if(!selectTemplate(id))return false;
 if(navigate)analyticsEvent('template_select',analyticsTopic(current.title));
 $('builder').hidden=false;
 if(navigate){const url=new URL(location.href);url.searchParams.set('template',id);url.hash='builder';history.replaceState(null,'',url);$('builder').scrollIntoView({block:'start'});$('builder-title').focus({preventScroll:true});}
 return true;
}
function clearSearch(){searchInput.value='';filter.value='';renderCategories();searchInput.focus({preventScroll:true})}
searchInput.addEventListener('input',renderCategories);filter.addEventListener('change',renderCategories);
$('search-form').addEventListener('submit',event=>{event.preventDefault();renderCategories();if(searchInput.value.trim())analyticsEvent(templates.some(t=>matches(t,searchInput.value))?'search_found':'search_empty',analyticsTopic(searchInput.value));$('requests').scrollIntoView({block:'start'})});
$('clear-search').addEventListener('click',clearSearch);$('reset-search').addEventListener('click',clearSearch);
renderCategories();selectTemplate(current.id);
 // Revalidate community content without reloading or discarding request edits.
 let refreshingCommunity=false;
 async function refreshCommunity(){
  if(refreshingCommunity||document.visibilityState==='hidden')return;
  refreshingCommunity=true;
  try{
   const url=new URL('/content/published.json',location.origin); url.searchParams.set('_refresh',String(Date.now()));
   const response=await fetch(url,{cache:'no-store',credentials:'same-origin'});
   if(!response.ok)return;
   const fresh=await response.json();
   if(!Array.isArray(fresh)||!fresh.every(t=>t&&typeof t.id==='string'&&typeof t.category==='string'&&typeof t.title==='string'&&typeof t.body==='string'))return;
   if(JSON.stringify(fresh)===JSON.stringify(window.BA_COMMUNITY_TEMPLATES||[]))return;
   window.BA_COMMUNITY_TEMPLATES=fresh;
   templates.splice(0,templates.length,...window.KCA_TEMPLATES,...fresh);
   const selected=filter.value;
   categories=[...new Set(templates.map(t=>t.category))].sort();
   for(const option of Array.from(filter.options)){if(option.value)option.remove();}
   for(const name of categories){const option=document.createElement('option');option.value=name;option.textContent=name;filter.append(option);}
   filter.value=categories.includes(selected)?selected:'';
   renderCategories();
  }catch(error){console.warn('Community template refresh unavailable',error);}
  finally{refreshingCommunity=false;}
 }
 window.addEventListener('pageshow',refreshCommunity);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshCommunity();});
 window.addEventListener('online',refreshCommunity);
 window.addEventListener('focus',refreshCommunity);
 setInterval(refreshCommunity,30000);
 refreshCommunity();

const requested=new URL(location.href).searchParams.get('template');
if(requested&&templates.some(t=>t.id===requested))openTemplate(requested,{navigate:false});
else if(location.hash==='#builder')openTemplate(current.id,{navigate:false});
function personalise(){body.value=personalisedBody();}
function hideContact(){$('contact').classList.add('hidden');}
council.addEventListener('input',()=>{recipient.value='';hideContact();$('lookup-status').textContent='';personalise();});
sender.addEventListener('input',personalise);
$('restore').addEventListener('click',()=>{if((body.value!==personalisedBody()||subject.value!==originalSubject) && !confirm('Restore the original wording using your current details? Your edits will be lost.'))return;subject.value=originalSubject;personalise();});
function status(message,kind=''){$('lookup-status').className='status '+kind;$('lookup-status').textContent=message;}
function normalize(value){return value.toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();}
function formatName(name){if(/council$/i.test(name))return name;return name+' Council';}
function showContact(contact){
$('contact').classList.remove('hidden');
$('contact-text').textContent=contact[1]?'FOI email found in an official council source. Please confirm it is still current.':'This council has an official FOI information page. Check it for its preferred submission method.';
$('contact-source').href=contact[2];
}
$('postcode-form').addEventListener('submit',async event=>{
event.preventDefault();let code=postcode.value.trim().toUpperCase().replace(/\s/g,'');if(!/^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(code)){status('Enter a full UK postcode, including the final three characters.','error');return;}
const button=$('lookup-button');button.disabled=true;button.textContent='Looking…';status('Finding your local council…');hideContact();
try{
const response=await fetch('https://api.postcodes.io/postcodes/'+encodeURIComponent(code),{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
if(!response.ok){throw new Error(response.status===404?'Postcode not found. Check the spelling and try again.':'The postcode service is unavailable. Enter your council manually.');}
const data=await response.json();const area=data.result;
if(!area || !area.admin_district)throw new Error('No council was found. Please enter the council name from your bill.');
if(!['England','Wales'].includes(area.country)){status('This template is written for England and Wales. '+area.country+' uses different legislation or arrangements. Please use local guidance.','error');return;}
const key=normalize(area.admin_district);
const contact=contactDirectory[key]||null;
council.value=contact?contact[0]:formatName(area.admin_district);recipient.value=contact?.[1]||'';personalise();
postcode.value=area.postcode||postcode.value;status('Council found: '+council.value+(recipient.value?'':'\nNo verified FOI email in our directory. Check your council’s official site and enter the address manually.')+(area.admin_county?'\nThere may also be a county council: '+area.admin_county+'. Check your council tax bill.':''),'success');
if(contact)showContact(contact);
}catch(error){status(error.name==='TimeoutError'||error.name==='AbortError'?'Lookup timed out. Please try again or enter your council manually.':error.message==='Failed to fetch'?'The postcode service could not be reached. Enter your council manually.':error.message,'error');}finally{button.disabled=false;button.textContent='Find council';}
});
function validate(){
if(!council.value.trim()||!sender.value.trim()||body.value.includes('[Council Name Here]')||body.value.includes('[Authority Name Here]')||body.value.includes('[Organisation Name Here]')||body.value.includes('[Your Name Here]')){$('action-status').textContent='Enter the public authority and your full name before continuing.';(!council.value.trim()?council:!sender.value.trim()?sender:body).focus();return false;}
if(!body.value.trim()||!subject.value.trim()){$('action-status').textContent='Please include a subject and message.';return false;}
return true;
}
async function copyText(value){try{await navigator.clipboard.writeText(value);return true}catch{const item=document.createElement('textarea');item.value=value;item.style.position='fixed';item.style.opacity='0';document.body.append(item);item.select();let copied=false;try{copied=document.execCommand('copy')}catch{}item.remove();return copied}}
$('copy').addEventListener('click',async()=>{if(!validate())return;const ok=await copyText(body.value);if(ok)analyticsEvent('template_copy',analyticsTopic(current.title));$('action-status').textContent=ok?'Email message copied. Paste it into your email app.':'Copy was blocked by your browser. Select the message and copy it manually.';if(!ok){body.focus();body.select();}});
$('copy-subject').addEventListener('click',async()=>{$('action-status').textContent=await copyText(subject.value)?'Subject copied.':'Copy was blocked. Select and copy the subject manually.';});
$('draft').addEventListener('click',()=>{if(!validate())return;if(recipient.value.trim()&&!recipient.checkValidity()){$('action-status').textContent='Enter a valid email address or leave the recipient blank.';recipient.focus();return}const address=encodeURIComponent(recipient.value.trim()).replace(/%40/g,'@');const mail='mailto:'+address+'?subject='+encodeURIComponent(subject.value)+'&body='+encodeURIComponent(body.value.replace(/\r?\n/g,'\r\n'));$('action-status').textContent='Opening your email app. Review the complete message and recipient before sending.';analyticsEvent('email_draft',analyticsTopic(current.title));window.location.href=mail;});
