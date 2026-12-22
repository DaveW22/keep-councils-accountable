'use strict';
(() => {
 const $=id=>document.getElementById(id), form=$('submission-form'), status=$('suggest-status');
 const get=id=>$(id).value.trim();
 const say=(text,err=false)=>{status.textContent=text;status.className='status '+(err?'error':'success');};
 function message(){
  if(!form.reportValidity())return null;
  if(!get('suggest-title')||!get('suggest-scope')||!get('suggest-body')){say('Enter the title, who the template applies to and the template wording.',true);return null;}
  const subject='Template suggestion: '+get('suggest-title');
  const body=['Template title: '+get('suggest-title'),'Request type: '+get('suggest-kind'),'Scope: '+get('suggest-scope'),'Why it may be useful: '+(get('suggest-why')||'Not provided'),'Original source/credit: '+(get('suggest-source')||'Not provided'),'Suggested wording:\n'+get('suggest-body'),'I confirm I have removed identifying and sensitive information, have permission to share this wording, and agree that Britain Asks may review, edit and consider it for publication. Please do not publish my email address or identity without specific agreement.'].join('\n\n');
  return {subject,body};
 }
 form.addEventListener('submit',e=>{
  e.preventDefault();const draft=message();if(!draft)return;
  const href='mailto:britainasks@gmail.com?subject='+encodeURIComponent(draft.subject)+'&body='+encodeURIComponent(draft.body);
  if(href.length>7000){say('Your email app may leave out part of a long message. Use Copy submission and paste it into a new email to britainasks@gmail.com.',true);return;}
  location.href=href;say('Your email app should open. Check the content and send it yourself; it will not be published automatically.');
 });
 $('submit-copy').addEventListener('click',async()=>{
  const draft=message();if(!draft)return;
  const text='To: britainasks@gmail.com\nSubject: '+draft.subject+'\n\n'+draft.body;
  try{await navigator.clipboard.writeText(text);say('Submission copied. Paste it into a new email and send it to britainasks@gmail.com.');}
  catch{say('Copy is unavailable here. Email the template wording with personal details removed, along with the other details.',true);}
 });
})();
