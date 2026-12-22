
'use strict';
const $=id=>document.getElementById(id);
const council=$('council'),sender=$('sender'),recipient=$('recipient'),body=$('body'),subject=$('subject'),postcode=$('postcode');
const templates=window.KCA_TEMPLATES;
const contactDirectory=window.KCA_CONTACTS;
let current=templates[0], template=current.body, originalSubject=current.subject;
let initialised=false;
function renderCategories(){
const grid=$('category-list');
for(const t of templates){
 let card=document.createElement('article');card.className='category-card';
 let content=document.createElement('div');content.className='category-card-inner';
 let label=document.createElement('p');label.className='category-name';label.textContent=t.category;
 let h=document.createElement('h3');h.textContent=t.title;
 let desc=document.createElement('p');desc.textContent=t.summary;
 let topics=document.createElement('div');topics.className='topics';
 for(const topic of t.topics){let s=document.createElement('span');s.className='topic';s.textContent=topic;topics.append(s)}
 let button=document.createElement('button');button.type='button';button.className='primary';button.textContent='Use this template';
 button.addEventListener('click',()=>{selectTemplate(t.id);document.getElementById('builder').scrollIntoView();});
 content.append(label,h,desc,topics,button);card.append(content);grid.append(card);
}}
function selectTemplate(id){const next=templates.find(t=>t.id===id);if(!next)return;
 if(initialised && current.id===id)return;
 if(current.id!==id && body.value && !confirm('Switch to a different request template? Your existing message edits will be lost.'))return;
 current=next;template=current.body;originalSubject=current.subject;subject.value=originalSubject;$('builder-title').textContent=current.title;$('template-credit').textContent=current.credit+' · '+current.scope;personalise();initialised=true;
}
renderCategories();selectTemplate(current.id);
function personalise(){body.value=template.replaceAll('[Council Name Here]',()=>council.value.trim()||'[Council Name Here]').replaceAll('[Your Name Here]',()=>sender.value.trim()||'[Your Name Here]');}
function hideContact(){$('contact').classList.add('hidden');}
council.addEventListener('input',()=>{recipient.value='';hideContact();$('lookup-status').textContent='';personalise();});
sender.addEventListener('input',personalise);
$('restore').addEventListener('click',()=>{if(body.value!==template && !confirm('Restore the original wording using your current details? Your edits will be lost.'))return;subject.value=originalSubject;personalise();});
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
if(!council.value.trim()||!sender.value.trim()||body.value.includes('[Council Name Here]')||body.value.includes('[Your Name Here]')){$('action-status').textContent='Enter your council and full name before continuing.';(!council.value.trim()?council:!sender.value.trim()?sender:body).focus();return false;}
if(!body.value.trim()||!subject.value.trim()){$('action-status').textContent='Please include a subject and message.';return false;}
return true;
}
async function copyText(value){try{await navigator.clipboard.writeText(value);return true}catch{const item=document.createElement('textarea');item.value=value;item.style.position='fixed';item.style.opacity='0';document.body.append(item);item.select();let copied=false;try{copied=document.execCommand('copy')}catch{}item.remove();return copied}}
$('copy').addEventListener('click',async()=>{if(!validate())return;const ok=await copyText(body.value);$('action-status').textContent=ok?'Email message copied. Paste it into your email app.':'Copy was blocked by your browser. Select the message and copy it manually.';if(!ok){body.focus();body.select();}});
$('copy-subject').addEventListener('click',async()=>{$('action-status').textContent=await copyText(subject.value)?'Subject copied.':'Copy was blocked. Select and copy the subject manually.';});
$('draft').addEventListener('click',()=>{if(!validate())return;if(recipient.value.trim()&&!recipient.checkValidity()){$('action-status').textContent='Enter a valid email address or leave the recipient blank.';recipient.focus();return}const address=encodeURIComponent(recipient.value.trim()).replace(/%40/g,'@');const mail='mailto:'+address+'?subject='+encodeURIComponent(subject.value)+'&body='+encodeURIComponent(body.value.replace(/\r?\n/g,'\r\n'));$('action-status').textContent='Opening your email app. Review the complete message and recipient before sending.';window.location.href=mail;});
