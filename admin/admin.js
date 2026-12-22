'use strict';
const $=id=>document.getElementById(id);
const config=window.BA_ADMIN_CONFIG;
let db, rows=[], active=null, factorId=null, busy=false;
const fields=['slug','title','category','scope','summary','subject','body','credit','topics','keywords','lookup_council','anonymised','permission_confirmed','accuracy_confirmed','status'];
const checks=new Set(['lookup_council','anonymised','permission_confirmed','accuracy_confirmed']);
const arrays=new Set(['topics','keywords']);
const msg=(text,error=false,id='notice')=>{$(id).textContent=text;$(id).classList.toggle('error',error)};
const fail=e=>msg(e?.message||'Something went wrong. Try again.',true);
function pane(id){for(const name of ['login','mfa','dashboard'])$(name).hidden=name!==id;$('signout').hidden=id==='login'}
function showAdminView(view){if(!$('admin-nav'))return;for(const el of document.querySelectorAll('[data-admin-view]'))el.hidden=el.dataset.adminView!==view;for(const el of document.querySelectorAll('[data-admin-target]')){if(el.dataset.adminTarget===view)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');}if(view==='templates')requestAnimationFrame(resizeEditors);}
for(const el of document.querySelectorAll('[data-admin-target]'))el.addEventListener('click',()=>{showAdminView(el.dataset.adminTarget);window.scrollTo({top:0,behavior:'instant'});});
function clearPrivate(){analyticsGeneration++;for(const id of ['overview-analytics','analytics-stats','overview-topics','analytics-topics'])$(id)?.replaceChildren();rows=[];active=null;factorId=null;if($('overview-stats'))$('overview-stats').replaceChildren();$('list').replaceChildren();$('stats').replaceChildren();$('edit-form').reset();$('preview-pane').hidden=true;$('preview-body').textContent='';$('enrollment').hidden=true;$('qr').removeAttribute('src');$('secret').textContent='';$('otp').value=''}
function readForm(){const row={};for(const key of fields){const el=$(key);row[key]=checks.has(key)?el.checked:arrays.has(key)?[...new Set(el.value.split(',').map(v=>v.trim()).filter(Boolean))]:el.value.trim()}return row}
function resizeEditors(){if(CSS.supports('field-sizing','content'))return;for(const el of document.querySelectorAll('#edit-form textarea')){el.style.height='auto';el.style.height=Math.min(Math.max(el.scrollHeight+2,72),window.innerHeight*.65)+'px';}}
for(const el of document.querySelectorAll('#edit-form textarea'))el.addEventListener('input',resizeEditors);
window.addEventListener('resize',resizeEditors);
function fill(row){
 active=row||null;$('edit-form').reset();$('slug').readOnly=Boolean(row?.published_commit);
 for(const key of fields){const el=$(key);if(checks.has(key))el.checked=Boolean(row?.[key]);else if(arrays.has(key))el.value=(row?.[key]||[]).join(', ');else el.value=row?.[key]|| (key==='status'?'draft':'')}
 $('delete-template').hidden=!row; requestAnimationFrame(resizeEditors); $('editor-title').textContent=row?'Edit template':'New template';$('preview-pane').hidden=true;msg(row?.published_at?'Last published: '+new Date(row.published_at).toLocaleString('en-GB')+'. Saving changes does not alter the live version.':'',false,'editor-status');
}
function render(){
 const stat=[['Managed templates',rows.length],['Drafts',rows.filter(x=>x.status==='draft').length],['In review',rows.filter(x=>x.status==='review').length],['Previously published',rows.filter(x=>x.published_at).length]];
 $('stats').replaceChildren(...stat.map(([label,count])=>{const d=document.createElement('div');d.className='stat';const n=document.createElement('strong');n.textContent=count;const s=document.createElement('span');s.textContent=label;d.append(n,s);return d}));
 if($('overview-stats'))$('overview-stats').replaceChildren(...$('stats').children.length?Array.from($('stats').children,x=>x.cloneNode(true)):[]);
 const query=$('search').value.trim().toLowerCase(), status=$('filter').value;
 const filtered=rows.filter(r=>(!status||r.status===status)&&[r.title,r.category,r.summary,...r.keywords,...r.topics].join(' ').toLowerCase().includes(query));
 $('count').textContent=filtered.length;
 $('list').replaceChildren(...filtered.map(r=>{const b=document.createElement('button');b.className='record';b.type='button';const title=document.createElement('strong');title.textContent=r.title;const meta=document.createElement('span');meta.textContent=r.category+' · '+r.status+(r.published_at?' · Previously published':'');b.append(title,meta);b.onclick=()=>{if(changed()&&!confirm('Discard unsaved edits?'))return;fill(r);$('editor').scrollIntoView({block:'start',behavior:'smooth'})};return b}));
 if(!filtered.length){const p=document.createElement('p');p.className='muted';p.textContent='No matching managed templates.';$('list').append(p)}
 const categories=new Set(['Finance & spending','Local government','Central government','Health & care','Public services','Education','Policing & justice','Environment',...rows.map(x=>x.category)]);
 $('categories').replaceChildren(...[...categories].sort().map(c=>{const e=document.createElement('option');e.value=c;return e}));
}
function changed(){const current=readForm();if(!active)return Object.keys(current).some(k=>k!=='status'&&(Array.isArray(current[k])?current[k].length:Boolean(current[k])));return fields.some(k=>JSON.stringify(current[k])!==JSON.stringify(active[k]))}
let analyticsGeneration=0;
async function loadAnalytics(){
 const generation=++analyticsGeneration;
 const since=new Date(Date.now()-29*86400000).toISOString().slice(0,10);
 const events=['page_view','template_select','template_copy','email_draft','search_found','search_empty'];
 const topics=['council_tax','foi','sar','cctv','roads','health','employment','education','policing','unclassified'];
 const labels=['Council tax','Freedom of information','Subject access requests','CCTV','Roads','Health','Employment','Education','Policing','Unclassified'];
 for(const id of ['overview-analytics-status','analytics-status'])$(id).textContent='Loading activity…';
 try{
 const count=async(event,topic)=>{let q=db.from('ba_analytics_events').select('event',{count:'exact',head:true}).gte('day',since).eq('event',event);if(topic)q=q.eq('topic',topic);const r=await q;if(r.error)throw r.error;return r.count||0;};
 const values=await Promise.all(events.map(e=>count(e)));
 const topicCounts=await Promise.all(topics.map(async(t,i)=>[labels[i],(await count('search_found',t))+(await count('search_empty',t))]));
 if(generation!==analyticsGeneration)return;
 const metrics=[['Page views',values[0]],['Template selections',values[1]],['Template copies',values[2]],['Email drafts opened',values[3]],['Searches',values[4]+values[5]],['Searches without results',values[5]]];
 for(const [id,items] of [['overview-analytics',[metrics[0],metrics[4],metrics[2],metrics[5]]],['analytics-stats',metrics]])$(id).replaceChildren(...items.map(([label,value])=>{const d=document.createElement('div');d.className='stat';const n=document.createElement('strong');n.textContent=value;const l=document.createElement('span');l.textContent=label;d.append(n,l);return d;}));
 for(const id of ['overview-analytics-status','analytics-status'])$(id).textContent=values.some(Boolean)?'Recorded activity · last 30 days':'No activity recorded yet.';
 for(const id of ['overview-topics','analytics-topics']){const el=$(id);el.replaceChildren();const ranked=topicCounts.filter(x=>x[1]>=5&&x[0]!=='Unclassified').sort((a,b)=>b[1]-a[1]);if(!ranked.length){el.textContent='Not enough search activity to rank topics yet.';}else for(const [label,value] of ranked){const p=document.createElement('p');p.textContent=label+' · '+value+' searches';el.append(p);}}
 }catch(e){if(generation!==analyticsGeneration)return;for(const id of ['overview-analytics-status','analytics-status'])$(id).textContent='Analytics unavailable. Try refreshing.';for(const id of ['overview-analytics','analytics-stats','overview-topics','analytics-topics'])$(id).replaceChildren();}
}
$('refresh-analytics').onclick=loadAnalytics;
$('overview-new').onclick=()=>{showAdminView('templates');$('new').click();window.scrollTo(0,0);};
async function load(){const {data,error}=await db.from('cms_templates').select('*').order('updated_at',{ascending:false});if(error)throw error;rows=data||[];render()}
async function route(){
 const {data:{user},error}=await db.auth.getUser();
 if(error||!user){clearPrivate();pane('login');return}
 const {data:member,error:membershipError}=await db.from('cms_admins').select('user_id').eq('user_id',user.id).maybeSingle();
 if(membershipError||!member){await db.auth.signOut();clearPrivate();pane('login');msg('This account is not an authorised Britain Asks editor.',true);return}
 const {data:aal,error:aalError}=await db.auth.mfa.getAuthenticatorAssuranceLevel();if(aalError)throw aalError;
 if(aal.currentLevel==='aal2'){await load();pane('dashboard');showAdminView('overview');void loadAnalytics();requestAnimationFrame(resizeEditors);msg('');return}
 pane('mfa');const {data:factors,error:factorsError}=await db.auth.mfa.listFactors();if(factorsError)throw factorsError;
 const verified=factors.totp.find(f=>f.status==='verified');
 if(verified){factorId=verified.id;$('enrollment').hidden=true;$('mfa-message').textContent='Enter the six-digit code from your authenticator app.'}
 else{
 // Remove abandoned, unverified enrollments to avoid accumulating factors.
 for(const f of factors.all.filter(f=>f.factor_type==='totp'&&f.status==='unverified')){const {error}=await db.auth.mfa.unenroll({factorId:f.id});if(error)throw error}
 const {data,error}=await db.auth.mfa.enroll({factorType:'totp',friendlyName:'Britain Asks admin'});if(error)throw error;
 factorId=data.id;$('mfa-message').textContent='Add Britain Asks to your authenticator, then enter the current six-digit code.';$('enrollment').hidden=false;$('qr').src=data.totp.qr_code;$('secret').textContent=data.totp.secret;
 }
}
async function run(fn){if(busy)return;busy=true;try{await fn()}catch(e){fail(e)}finally{busy=false}}
$('login-form').onsubmit=e=>{e.preventDefault();run(async()=>{if(!db)throw Error('Administration is not connected yet.');msg('Signing in…');const {error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});$('password').value='';if(error)throw error;await route()})};
$('mfa-form').onsubmit=e=>{e.preventDefault();run(async()=>{const {error}=await db.auth.mfa.challengeAndVerify({factorId,code:$('otp').value});$('otp').value='';if(error)throw error;$('enrollment').hidden=true;$('qr').removeAttribute('src');$('secret').textContent='';await route()})};
$('signout').onclick=()=>run(async()=>{if(changed()&&!confirm('Sign out and discard unsaved edits?'))return;await db.auth.signOut();clearPrivate();pane('login');msg('Signed out.');});
$('new').onclick=()=>{if(changed()&&!confirm('Discard unsaved edits?'))return;fill(null);$('editor').scrollIntoView({block:'start',behavior:'smooth'})};
$('search').oninput=render;$('filter').onchange=render;
$('title').oninput=()=>{if(!active)$('slug').value=$('title').value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80).replace(/-$/,'')};
$('edit-form').onsubmit=e=>{e.preventDefault();run(async()=>{
 const row=readForm();if(row.status==='approved'&&!(row.anonymised&&row.permission_confirmed&&row.accuracy_confirmed))throw Error('Complete all editorial checks before approving.');
 if(row.slug==='council-tax-foi')throw Error('This slug is reserved for the original template.');
 if(row.topics.length>12||row.keywords.length>30||[...row.topics,...row.keywords].some(x=>x.length>80))throw Error('Use up to 12 topics and 30 keywords, each at most 80 characters.');
 row.updated_at=new Date().toISOString();
 let q=active?db.from('cms_templates').update(row).eq('id',active.id).eq('updated_at',active.updated_at):db.from('cms_templates').insert(row);
 const {data,error}=await q.select('*').maybeSingle();if(error)throw error;if(!data)throw Error('This draft has changed in another session. Reload before editing.');
 await load();fill(data);
 if(data.status!=='approved'){
  msg('Removing any public version…',false,'editor-status');
  const {data:result,error:removeError}=await db.functions.invoke('publish-template',{body:{id:data.id,updated_at:data.updated_at,action:'unpublish'}});
  if(removeError||!result?.commit||result.warning){msg('Saved privately, but public removal failed. Save again to retry.',true,'editor-status');throw Error('Public removal not confirmed. The previous version may still be visible.')}
  await load();fill(rows.find(r=>r.id===data.id));msg('Public removal committed. Pages may take several minutes to deploy. '+(result.warning||''),false,'editor-status');
 }else msg('Saved privately.',false,'editor-status');
 msg('');
 })};
$('delete-template').onclick=()=>run(async()=>{
 if(!active||changed())throw Error('Save or discard your edits before deleting.');
 const target=active;
 if(!confirm('Permanently delete "'+target.title+'"? This removes the public version and the admin record. Public Git history may retain previous versions.'))return;
 msg('Removing public version…',false,'editor-status');
 const {data:result,error}=await db.functions.invoke('publish-template',{body:{id:target.id,updated_at:target.updated_at,action:'unpublish'}});
 if(error||!result?.commit||result.warning)throw Error('Public removal or metadata update not confirmed. No database record deleted. Refresh and retry.');
 const {data:deleted,error:deleteError}=await db.from('cms_templates').delete().eq('id',target.id).eq('updated_at',target.updated_at).is('published_commit',null).select('id').maybeSingle();
 if(deleteError||!deleted)throw Error('Public removal committed, but database deletion failed. Refresh and retry.');
 await load();fill(null);msg('Template deleted. Public removal may take several minutes to deploy.');
});
$('preview').onclick=()=>{const row=readForm();$('preview-title').textContent=row.title;$('preview-summary').textContent=row.summary;$('preview-subject').textContent='Subject: '+row.subject;$('preview-body').textContent=row.body;$('preview-pane').hidden=false;$('preview-pane').scrollIntoView({block:'start'})};
$('publish').onclick=()=>run(async()=>{
 if(!active||changed())throw Error('Save your changes privately before publishing.');
 if(active.status!=='approved'||!active.anonymised||!active.permission_confirmed||!active.accuracy_confirmed)throw Error('Approve the template and complete every editorial check first.');
 if(!confirm('Publish this reviewed template publicly? Its wording, tags and credit will become part of the public GitHub history.'))return;
 msg('Publishing…',false,'editor-status');
 const {data,error}=await db.functions.invoke('publish-template',{body:{id:active.id,updated_at:active.updated_at}});
 if(error){let reason='Publishing failed. No publication is confirmed.';try{reason=(await error.context.json()).error||reason}catch{}throw Error(reason)}
 await load();const updated=rows.find(r=>r.id===active.id);fill(updated);msg('GitHub commit created. Pages may take several minutes to deploy. '+(data.warning||''),false,'editor-status');
});
window.addEventListener('beforeunload',e=>{if(!$('dashboard').hidden&&changed()){e.preventDefault();e.returnValue=''}});
if(!config?.url||!config?.key||!window.supabase){$('login-form').querySelector('button').disabled=true;msg('Administration setup is pending. The public website is unaffected.',true)}
else{db=window.supabase.createClient(config.url,config.key,{auth:{storage:sessionStorage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});run(route);}
