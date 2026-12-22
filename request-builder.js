'use strict';
(() => {
 const $ = id => document.getElementById(id);
 const f=$('request-form'),sub=$('request-subject'),msg=$('request-message'),status=$('request-status'),recipient=$('request-recipient');
 let generated=false,dirty=false;
 const get=id=>$(id).value.trim();
 const kind=()=>f.querySelector('input[name="kind"]:checked').value;
 const say=(s,error=false)=>{status.textContent=s;status.className='status '+(error?'error':'success');};
 function updateType(){
  const sar=kind()==='sar';
  $('foi-fields').hidden=sar;$('law').disabled=sar;$('law').required=!sar;$('sar-info').hidden=!sar;
  $('recipient-label').textContent=sar?'Official privacy or data protection email (optional)':'Official FOI email (optional)';
  $('contact-hint').textContent=sar?'Check the organisation’s privacy notice for the correct contact. Send from your own email and verify the recipient.':'Check the organisation’s official FOI page. The email address you send from can be used for replies.';
  $('records-label').textContent=sar?'What personal data do you want to receive? *':'What recorded information do you want? *';
  $('records').placeholder=sar?'e.g. Copies of correspondence about me, account records and relevant notes (do not enter sensitive personal details)':'e.g. Copies of contracts for a specified service and related spending records';
 }
 function markStale(){
  if(generated){dirty=true;say('Details changed. Generate a new draft to use the updated details.',true);$('request-open').disabled=true;$('request-copy').disabled=true;}
 }
 f.querySelectorAll('input[name=kind]').forEach(r=>r.addEventListener('change',()=>{updateType();markStale();}));
 f.querySelectorAll('.tool-details input,.tool-details textarea,.tool-details select').forEach(el=>el.addEventListener('input',markStale));
 function makeDraft(){
  const sar=kind()==='sar',org=get('organisation'),name=get('request-name'),records=get('records'),period=get('period'),format=get('format');
  if(!org||!name||!records){say('Please enter the organisation, your name and the information you want.',true);return;}
  const law=get('law')==='scotland'?'Freedom of Information (Scotland) Act 2002':'Freedom of Information Act 2000';
  const title=sar?'Subject Access Request – '+org:'Freedom of Information request – '+org;
  const date=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric'}).format(new Date());
  const paragraphs=[date,sar?'Dear Data Protection Team at '+org+',':'Dear Freedom of Information Team at '+org+',',
    sar?'I am making a subject access request for my own personal data under the applicable UK data protection legislation. Please confirm whether you process personal data about me and provide a copy of the following information:':'Under the '+law+', I would like to request the following recorded information:',
    records];
  if(period)paragraphs.push('Relevant date range: '+period+'.');
  if(sar)paragraphs.push('Please also provide the accompanying information required by the applicable right of access, including the purposes of processing, relevant categories of personal data, recipients, retention arrangements and the source of the data where applicable. If you need further information to verify my identity or locate the records, please tell me how to provide it securely.');
  if(format)paragraphs.push('I would prefer to receive the information in '+format+'.');
  paragraphs.push(sar?'Please contact me at this email address if you need any clarification.':'If any part of the request cannot be fulfilled, please explain the reason and provide advice and assistance on how I could refine it. Please reply to this email address.');
  paragraphs.push('Kind regards,\n'+name);
  sub.value=title;msg.value=paragraphs.join('\n\n');generated=true;dirty=false;$('request-open').disabled=false;$('request-copy').disabled=false;
  say('Draft generated. Review the wording and check the recipient before sending.');$('preview-title').focus({preventScroll:true});$('preview-title').scrollIntoView({block:'start'});
 }
 f.addEventListener('submit',e=>{e.preventDefault();if(generated&&!confirm('Generate a new draft? This replaces the current email and any edits.'))return;makeDraft();});
 async function copy(text){try{await navigator.clipboard.writeText(text);say('Email copied. Paste it into your mail app.');}catch{say('Copy is unavailable here. Select and copy the subject and message manually.',true);msg.focus();msg.select();}}
 $('request-copy').addEventListener('click',()=>{if(generated&&!dirty&&msg.value.trim())copy('Subject: '+sub.value+'\n\n'+msg.value);});
 $('request-open').addEventListener('click',()=>{
  if(!generated||dirty||!msg.value.trim()||!sub.value.trim()){say('Review and generate a complete draft first.',true);return;}
  if(!recipient.reportValidity())return;
  const addr=recipient.value.trim();if(addr&&/[?&#%,\r\n]/.test(addr)){say('Enter a single valid recipient email address.',true);return;}
  const link='mailto:'+encodeURIComponent(addr).replace(/%40/g,'@')+'?subject='+encodeURIComponent(sub.value)+'&body='+encodeURIComponent(msg.value);
  if(link.length>7000){say('This draft may be too long for your email app. Use Copy email and paste the message manually.',true);return;}
  location.href=link;say('Your email app should open. Review the draft before sending.');
 });
 $('request-clear').addEventListener('click',()=>{if(!confirm('Clear all request details and the draft?'))return;f.reset();sub.value='';msg.value='';generated=false;dirty=false;$('request-open').disabled=true;$('request-copy').disabled=true;updateType();say('Request cleared.');$('organisation').focus();});
 updateType();
})();
