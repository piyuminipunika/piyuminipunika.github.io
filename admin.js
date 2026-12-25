'use strict';
(() => {
const P=Portfolio,{$,arr,str,el,safe,link,image,append,clone,uniqueId,wordList}=P;
const OWNER='piyuminipunika', REPO='piyuminipunika.github.io', BRANCH='main';
const API='https://api.github.com/repos/'+OWNER+'/'+REPO+'/contents/';
const F=(key,label,type='text',opts={})=>({key,label,type,...opts});
const base=[F('title','Title','text',{required:true,full:true}),F('description','Short description','textarea',{full:true}),F('details','Additional details','textarea',{full:true})];
const imageField=(label='Cover photo')=>F('image',label,'image',{full:true});
const commonMedia=[imageField(),F('gallery','Additional photos','gallery',{full:true}),F('certificate','Certificate / supporting document','document',{full:true}),F('url','Related website / event link','url',{full:true})];
const schema={
  profile:{label:'Profile & contact',icon:'◉',description:'Edit your name, introduction, photo, education, links and CV.',fields:[
    F('name','Full name','text',{required:true}),F('role','Professional title'),F('headline','Hero headline','text',{full:true}),F('intro','Short introduction','textarea',{full:true}),F('about','About me','textarea',{full:true}),F('location','Location'),F('university','University'),F('education','Education details','text',{full:true}),F('portrait','Profile photograph','image',{full:true}),F('github','GitHub profile','url'),F('linkedin','LinkedIn profile','url'),F('email','Public contact email','email'),F('resume','CV / résumé PDF or link','document',{full:true})]},
  projects:{label:'Projects',icon:'▣',description:'Manage technical projects, source code, photographs and demos.',fields:[
    F('title','Project name','text',{required:true,full:true}),F('label','Project area'),F('status','Status / project type'),F('category','Categories','list',{full:true,help:'Use comma-separated categories, e.g. robotics, hardware, ml, research, software.'}),F('description','Short description','textarea',{required:true,full:true}),F('details','Project details','textarea',{full:true}),F('technologies','Technologies / skills','list',{full:true,help:'Comma-separated, e.g. ROS 2, Python, Gazebo'}),F('github','GitHub repository link','url'),F('video','Video / demo URL','url'),
    F('liveSite','Live website URL','url'),F('liveLabel','Website button text'),
    F('coverClip','Cover video URL','url',{help:'Direct HTTPS MP4 or WebM. Plays silently over the cover.'}),
    F('sortRank','Display order','text',{help:'Lower numbers first. Leave blank for existing order.'}),
    F('extraDemos','Additional demo URLs','textarea',{full:true,help:'One HTTPS video URL per line.'}),
    F('embedSite','Website preview in details (yes / no)','text',{help:'Enter yes for trusted websites that allow embedding.'}),imageField(),F('imageAlt','Image description for accessibility','text',{full:true}),F('imageCaption','Image caption','text',{full:true}),F('gallery','Additional photos','gallery',{full:true})]},
  research:{label:'Research',icon:'✳',description:'Document studies, experiments, progress and research outputs.',fields:[...base,F('organization','Affiliation / research context'),F('status','Research status'),F('tags','Research areas / technologies','list',{full:true}),imageField(),F('gallery','Research images','gallery',{full:true}),F('url','Paper, repository or project link','url',{full:true})]},
  achievements:{label:'Achievements',icon:'◇',description:'Add competitions, hackathons, awards, roles and notable milestones.',fields:[F('title','Competition / achievement name','text',{required:true,full:true}),F('organization','Organizer / institution'),F('date','Date','text',{help:'Use YYYY-MM-DD, YYYY-MM or a year.'}),F('result','Result / role / recognition','text',{full:true,help:'E.g. participant, finalist, team member, or actual placement.'}),...base.slice(1),...commonMedia]},
  certificates:{label:'Certificates',icon:'▤',description:'Add Coursera, online courses, workshops and verified credentials.',fields:[F('title','Course / certificate title','text',{required:true,full:true}),F('issuer','Issuing organization / provider'),F('date','Completion date','text',{help:'Use YYYY-MM-DD, YYYY-MM or a year.'}),F('credentialId','Credential ID (optional)'),F('credentialUrl','Verification / credential link','url',{full:true}),F('description','Course summary','textarea',{full:true}),F('details','Skills or topics covered','textarea',{full:true}),...commonMedia.slice(0,3)]},
  skills:{label:'Skills',icon:'⌁',description:'Create skill groups and manage their technologies.',fields:[F('title','Skill group','text',{required:true,full:true}),F('items','Skills / tools','list',{required:true,full:true,help:'Separate skills with commas.'})]},
  gallery:{label:'Photo gallery',icon:'▧',description:'Add personal, competition, research or project photos with captions.',fields:[F('title','Photo title','text',{required:true,full:true}),F('date','Photo / event date'),F('organization','Event / place'),F('description','Caption','textarea',{full:true}),F('image','Main photo','image',{required:true,full:true}),F('gallery','Additional photos','gallery',{full:true}),F('url','Related link','url',{full:true})]},
  learning:{label:'Learning resources',icon:'▱',description:'Add your tutorials, notes, educational repositories or resources.',fields:[F('title','Resource title','text',{required:true,full:true}),F('description','Description','textarea',{full:true}),F('url','Resource link','url',{required:true,full:true})]}
};
let state={token:null,data:null,sha:{},section:'overview',editing:null,dirty:false,busy:false,uploads:{},removed:{},gallery:[],pendingGallery:[],objectUrls:[],fileUrls:new Map()};
const pathFor=k=>k==='projects'?'projects.json':'profile.json';
const rootFor=(k,source=state.data)=>k==='projects'?source.projects:source.profile;
const listFor=(k,source=state.data)=>arr(rootFor(k,source)[k]);
const currentRecord=()=>state.section==='profile'?state.data.profile.profile:(listFor(state.section).find(x=>x.id===state.editing)||{});
const setNotice=(msg,type='ok')=>{const n=$('notice');n.hidden=!msg;n.className='notice '+(type==='error'?'error':type==='info'?'info':'');n.textContent=msg;if(type==='error')n.scrollIntoView({block:'nearest',behavior:'smooth'})};
function setDirty(v){state.dirty=v;$('unsaved').hidden=!v}
function canLeave(){return !state.dirty||confirm('Discard unsaved changes in this editor?')}
function cleanUploads(){state.objectUrls.forEach(URL.revokeObjectURL);state.objectUrls=[];state.fileUrls.clear();state.uploads={};state.removed={};state.gallery=[];state.pendingGallery=[];}
function objectUrl(f){if(state.fileUrls.has(f))return state.fileUrls.get(f);const u=URL.createObjectURL(f);state.objectUrls.push(u);state.fileUrls.set(f,u);return u}
function setBusy(v){state.busy=v;['publish','delete','reset','add','connect','disconnect','open-connect','backup','search','token'].forEach(id=>$(id).disabled=v);$('sections').querySelectorAll('button').forEach(b=>b.disabled=v);$('entries').querySelectorAll('button').forEach(b=>b.disabled=v);$('fields').querySelectorAll('input,textarea,button,select').forEach(b=>b.disabled=v);$('publish').textContent=v?'Publishing / connecting…':'Publish to GitHub ↗';}
function updateConnection(){const connected=!!state.token;$('header-state').className='pill '+(connected?'connected':'neutral');$('header-state').textContent=connected?'GitHub connected':'Preview mode';$('open-connect').textContent=connected?'Connection settings':'Connect GitHub';$('disconnect').hidden=!connected;$('publish-hint').textContent=connected?'Publishing commits changes to GitHub; the public site updates after Pages deployment.':'Connect GitHub to publish changes. Previewing does not change your website.';}
function renderNav(){
 const nav=$('sections');nav.replaceChildren();for(const [k,config] of Object.entries({overview:{label:'Overview',icon:'◫'},...schema})){const b=el('button',state.section===k?'active':'');b.type='button';append(b,el('span','nav-icon',config.icon),el('span','nav-label',config.label));if(k!=='overview'&&k!=='profile'&&state.data)b.append(el('span','nav-count',listFor(k).length));b.addEventListener('click',()=>navigate(k));nav.append(b)}
}
function overview(){const root=$('stat-grid');root.replaceChildren();for(const k of ['projects','research','achievements','certificates','skills','gallery']){const button=el('button','stat-card');button.type='button';append(button,el('span','',schema[k].label),el('strong','',listFor(k).length),el('span','','Manage →'));button.addEventListener('click',()=>navigate(k));root.append(button)}}
function navigate(k,force=false){
 if(state.busy||!state.data||(!force&&!canLeave()))return;
 state.section=k;state.editing=null;setDirty(false);cleanUploads();$('search').value='';$('overview').hidden=k!=='overview';$('workspace').hidden=k==='overview';$('entries-panel').hidden=k==='profile';$('workspace').classList.toggle('profile-only',k==='profile');
 $('page-heading').textContent=k==='overview'?'Overview':schema[k].label;$('page-description').textContent=k==='overview'?'Manage the information shown on your public portfolio.':schema[k].description;renderNav();
 if(k==='overview'){overview();return;}
 $('list-heading').textContent=schema[k].label;
 if(k!=='profile'&&listFor(k).length)state.editing=listFor(k)[0].id;
 renderEntries();renderEditor();
}
function renderEntries(){
 const host=$('entries');host.replaceChildren();if(state.section==='overview'||state.section==='profile')return;
 const q=$('search').value.toLowerCase();const items=listFor(state.section).filter(r=>[r.title,r.organization,r.issuer,r.status].map(str).join(' ').toLowerCase().includes(q));
 if(!items.length)host.append(el('p','empty-state',q?'No matching entries.':'No entries yet. Click Add to create one.'));
 items.forEach(r=>{const b=el('button','entry'+(state.editing===r.id?' active':''));b.type='button';append(b,el('strong','',r.title||'Untitled'),el('span','',r.organization||r.issuer||r.status||r.date||'Portfolio entry'));b.addEventListener('click',()=>select(r.id));host.append(b)});
}
function select(id){if(state.busy||!canLeave())return;state.editing=id;setDirty(false);renderEntries();renderEditor()}
function fieldId(k){return 'field-'+k}
function filePreview(holder,key,value,pending,kind){
 holder.replaceChildren();if(!value&&!pending)return;
 if(kind==='image'){const photo=pending?el('img'):image(value,'Current photo');if(photo&&pending){photo.src=objectUrl(pending);photo.alt='Selected photo'}append(holder,photo)}
 if(pending)holder.append(el('span','',pending.name));else if(safe(value)){append(holder,link(kind==='document'?'View current file ↗':'Open photo ↗',value));}
 const remove=el('button','small-button','Remove');remove.type='button';remove.addEventListener('click',()=>{delete state.uploads[key];state.removed[key]=true;$(fieldId(key)).value='';const urlField=$(fieldId(key)+'-url');if(urlField)urlField.value='';holder.replaceChildren();setDirty(true);preview()});holder.append(remove);
}
function verifyFile(f,kind){
 if(!f)return;const allowed=['image/jpeg','image/png','image/webp','image/gif'];if(kind==='document')allowed.push('application/pdf');
 if(!allowed.includes(f.type))throw Error('Select JPEG, PNG, WebP, GIF'+(kind==='document'?' or PDF':'')+'.');
 const max=kind==='document'?10:5;if(f.size>max*1024*1024)throw Error('File exceeds '+max+' MB. Please choose a smaller file.');
}
function galleryRender(holder){
 holder.replaceChildren();state.gallery.forEach((path,i)=>{const tile=el('div');append(tile,image(path,'Gallery photo'),removeBtn(()=>{state.gallery.splice(i,1);setDirty(true);galleryRender(holder);preview()}));holder.append(tile)});
 state.pendingGallery.forEach((item,i)=>{const tile=el('div');const im=el('img');im.src=item.preview;im.alt=item.file.name;append(tile,im,removeBtn(()=>{state.pendingGallery.splice(i,1);setDirty(true);galleryRender(holder);preview()}));holder.append(tile)});
}
function removeBtn(fn){const b=el('button','small-button','Remove');b.type='button';b.addEventListener('click',fn);return b}
function renderEditor(){
 cleanUploads();const rec=currentRecord();const section=state.section;const config=schema[section];const fields=$('fields');fields.replaceChildren();$('editor-mode').textContent=section==='profile'?'Edit profile':state.editing?'Edit entry':'New entry';$('editor-title').textContent=section==='profile'?'Personal information':rec.title||'Create '+config.label.toLowerCase()+' entry';$('delete').hidden=section==='profile'||!state.editing;
 config.fields.forEach(f=>{
   const wrap=el('div','field'+(f.full?' full':''));const lab=el('label','field-label',f.label+(f.required?' *':''));lab.htmlFor=fieldId(f.key);wrap.append(lab);
   if(f.type==='gallery'){
     state.gallery=arr(rec[f.key]).filter(v=>safe(v));const holder=el('div','gallery-admin');const input=el('input');input.type='file';input.multiple=true;input.accept='image/jpeg,image/png,image/webp,image/gif';input.id=fieldId(f.key);input.addEventListener('change',()=>{try{const files=[...input.files];files.forEach(x=>verifyFile(x,'image'));files.forEach(file=>state.pendingGallery.push({file,preview:objectUrl(file)}));setDirty(true);galleryRender(holder);preview()}catch(e){setNotice(e.message,'error')}input.value=''});append(wrap,holder,input,el('small','','Choose one or more photos, up to 5 MB each.'));galleryRender(holder);
   }else if(f.type==='image'||f.type==='document'){
     const holder=el('div','file-current');const input=el('input');input.type='file';input.id=fieldId(f.key);input.accept=f.type==='image'?'image/jpeg,image/png,image/webp,image/gif':'application/pdf,image/jpeg,image/png,image/webp,image/gif';
     const url=el('input');url.type='text';url.id=fieldId(f.key)+'-url';url.placeholder='Or paste an HTTPS link';url.setAttribute('aria-label',f.label+' URL');
     if(safe(rec[f.key])&&/^https:/i.test(rec[f.key]))url.value=rec[f.key];
     input.addEventListener('change',()=>{try{const file=input.files[0];if(!file)return;verifyFile(file,f.type);state.uploads[f.key]=file;state.removed[f.key]=false;url.value='';filePreview(holder,f.key,'',file,f.type);setDirty(true);preview()}catch(e){input.value='';setNotice(e.message,'error')}});
     url.addEventListener('input',()=>{delete state.uploads[f.key];input.value='';state.removed[f.key]=!url.value.trim();filePreview(holder,f.key,url.value,null,f.type);setDirty(true);preview()});
     append(wrap,holder,input,url,el('small','',f.type==='image'?'JPEG, PNG, WebP or GIF up to 5 MB, or an HTTPS image link.':'PDF or image up to 10 MB, or an HTTPS document link.'));filePreview(holder,f.key,rec[f.key],null,f.type);
   }else{
     const input=el(f.type==='textarea'?'textarea':'input');input.id=fieldId(f.key);if(f.type!=='textarea')input.type=f.type==='email'?'email':'text';if(f.type==='url')input.placeholder='https://…';input.required=!!f.required;input.value=f.type==='list'?arr(rec[f.key]).join(', '):str(rec[f.key]);input.addEventListener('input',()=>{setDirty(true);preview()});wrap.append(input);
   }
   if(f.help)wrap.append(el('small','',f.help));fields.append(wrap);
 });preview();
}
function preview(){
 const section=state.section,rec=currentRecord(), title=$('field-title')?.value||$('field-name')?.value||'Your '+schema[section].label.toLowerCase()+' title',desc=$('field-description')?.value||$('field-intro')?.value||$('field-items')?.value||'Your content appears here.';
 const key=section==='profile'?'portrait':'image',imgURL=state.uploads[key]?objectUrl(state.uploads[key]):($('field-'+key+'-url')?.value||(!state.removed[key]?rec[key]:''));
 const node=el('div','preview-content');if(imgURL){const im=el('img');if(imgURL.startsWith('blob:')||safe(imgURL)){im.src=imgURL;im.alt='Draft image';node.append(im)}}const copy=el('div');append(copy,el('h3','',title),el('p','',desc));node.append(copy);$('preview').replaceChildren(node);
}
function validateUrl(v,name){if(!v)return '';if(!safe(v,false))throw Error(name+' must be a valid HTTPS link.');return safe(v,false)}
function readRecord(){
 const rec=clone(currentRecord()),config=schema[state.section];if(state.section!=='profile'&&!state.editing)rec.id=uniqueId();
 for(const f of config.fields){
   if(f.type==='gallery'){rec[f.key]=[...state.gallery];continue}
   if(f.type==='image'||f.type==='document'){
     const url=$(fieldId(f.key)+'-url').value.trim();if(state.uploads[f.key]){rec[f.key]='';continue}
     if(url)rec[f.key]=validateUrl(url,f.label);else if(state.removed[f.key])rec[f.key]='';else rec[f.key]=safe(rec[f.key]);
     if(f.required&&!rec[f.key])throw Error(f.label+' is required.');continue
   }
   const value=$(fieldId(f.key)).value.trim();if(f.required&&!value)throw Error(f.label+' is required.');
   if(f.type==='list')rec[f.key]=wordList(value).map(x=>f.key==='category'?x.toLowerCase().replace(/^machine learning$/,'ml'):x);
   else if(f.type==='url')rec[f.key]=validateUrl(value,f.label);
   else if(f.key==='extraDemos')rec[f.key]=value.split(/\s+/).filter(Boolean).map(u=>validateUrl(u,f.label)).join('\n');
   else if(f.key==='sortRank' && value && !/^\d+$/.test(value))throw Error('Enter a whole number for display order.');
   else if(f.key==='embedSite' && value && !/^(yes|no)$/i.test(value))throw Error('Enter yes or no for website preview.');
   else rec[f.key]=value;
 }return rec;
}
function b64(bytes){let bin='';for(let i=0;i<bytes.length;i+=16384)bin+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(bin)}
function decode(v){return new TextDecoder().decode(Uint8Array.from(atob(v.replace(/\s/g,'')),c=>c.charCodeAt(0)))}
async function request(path,method='GET',body=undefined){
 if(!state.token)throw Error('Connect GitHub first.');
 const url=API+path.split('/').map(encodeURIComponent).join('/')+(method==='GET'?'?ref='+encodeURIComponent(BRANCH):'');
 const res=await fetch(url,{method,cache:'no-store',headers:{Authorization:'Bearer '+state.token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2026-03-10',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
 if(!res.ok){let msg='';try{msg=(await res.json()).message||''}catch{}if(res.status===401)throw Error('GitHub token is invalid or expired. Reconnect with a valid token.');if(res.status===403)throw Error('GitHub denied access. Check the selected repository and Contents: read and write permission.');if(res.status===409||res.status===422)throw Error('GitHub rejected the update or detected a conflict. Reconnect to load the latest data before retrying. ('+res.status+')');throw Error('GitHub error '+res.status+' for '+path+': '+msg)}
 return res.json();
}
function validateData(p,j){if(!p||typeof p.profile!=='object'||!p.profile||!Array.isArray(j?.projects))throw Error('Portfolio JSON is missing or not in the expected format.');for(const k of ['research','achievements','certificates','skills','gallery','learning'])if(!Array.isArray(p[k]))throw Error('profile.json is missing '+k+'.')}
async function connect(){
 if(!canLeave())return;const token=$('token').value.trim();if(!token)return;
 $('token').value='';state.token=token;setBusy(true);setNotice('Connecting and loading the latest repository content…','info');
 let success=false;try{const [p,j]=await Promise.all([request('profile.json'),request('projects.json')]);const profile=JSON.parse(decode(p.content)),projects=JSON.parse(decode(j.content));validateData(profile,projects);state.data={profile,projects};state.sha={'profile.json':p.sha,'projects.json':j.sha};success=true;setDirty(false);setNotice('Connected. Latest portfolio content loaded. You can now publish edits.');}
 catch(e){state.token=null;state.sha={};setNotice(e.message+' Install all portfolio upgrade files before connecting.','error')}
 finally{setBusy(false);updateConnection();if(success)navigate(state.section,true)}
}
async function upload(file,folder){
 const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','application/pdf':'pdf'}[file.type];const base=file.name.replace(/\.[^.]+$/,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,45)||'file';const path='assets/uploads/'+folder+'/'+base+'-'+uniqueId()+'.'+ext;
 await request(path,'PUT',{message:'Upload portfolio media: '+base,content:b64(new Uint8Array(await file.arrayBuffer())),branch:BRANCH});return path;
}
async function saveData(k,next,action){
 const path=pathFor(k);if(!state.sha[path])throw Error('Connect to GitHub before publishing.');const res=await request(path,'PUT',{message:action,content:b64(new TextEncoder().encode(JSON.stringify(next,null,2)+'\n')),sha:state.sha[path],branch:BRANCH});state.sha[path]=res.content.sha;
 if(k==='projects')state.data.projects=next;else state.data.profile=next;
}
async function publish(e){
 e.preventDefault();if(state.busy)return;if(!state.token){$('connect-panel').hidden=false;setNotice('Connect to GitHub before publishing. Your open draft is not saved. Connecting loads the latest repository content, so connect first before making edits.','info');$('connect-panel').scrollIntoView({block:'start',behavior:'smooth'});return}
 const k=state.section;let rec;try{rec=readRecord()}catch(err){setNotice(err.message,'error');return}
 if((Object.keys(state.uploads).length||state.pendingGallery.length)&&!confirm('These files will be uploaded to your public GitHub repository. Check that they contain no private information. Continue?'))return;
 setBusy(true);setNotice('Uploading media and publishing changes…','info');
 try{
   // Check the source SHA before uploads. Final Contents update also includes SHA.
   const latest=await request(pathFor(k));if(latest.sha!==state.sha[pathFor(k)])throw Error('This section changed on GitHub since you connected. Reconnect to load the latest version.');
   for(const [key,file] of Object.entries(state.uploads))rec[key]=await upload(file,k);
   for(const item of state.pendingGallery){rec.gallery=arr(rec.gallery);rec.gallery.push(await upload(item.file,k))}
   const next=clone(rootFor(k));if(k==='profile')next.profile=rec;else{const index=next[k].findIndex(x=>x.id===rec.id);if(index<0)next[k].unshift(rec);else next[k][index]=rec}
   await saveData(k,next,'Update portfolio '+k+': '+(rec.title||rec.name||'content'));
   state.editing=k==='profile'?null:rec.id;setDirty(false);setNotice('Published to GitHub successfully. Your public website will update after GitHub Pages deploys.');renderNav();renderEntries();renderEditor();
 }catch(err){setNotice(err.message+' No content record was confirmed saved. Uploaded files may remain in the repository; reconnect if a conflict occurred.','error')}
 finally{setBusy(false)}
}
async function deleteEntry(){
 if(state.busy||!state.editing)return;if(!state.token){setNotice('Connect to GitHub to remove this entry.','error');return}const k=state.section,rec=currentRecord();if(!confirm('Remove “'+rec.title+'” from the public portfolio? Uploaded media files will remain in the repository.'))return;
 setBusy(true);try{const next=clone(rootFor(k));next[k]=next[k].filter(x=>x.id!==state.editing);await saveData(k,next,'Remove portfolio '+k+' entry');setDirty(false);state.editing=next[k][0]?.id||null;setNotice('Entry removed. GitHub Pages will update after deployment.');renderNav();renderEntries();renderEditor()}catch(e){setNotice(e.message,'error')}finally{setBusy(false)}
}
$('open-connect').addEventListener('click',()=>{$('connect-panel').hidden=!$('connect-panel').hidden});$('connect-form').addEventListener('submit',e=>{e.preventDefault();connect()});
$('disconnect').addEventListener('click',()=>{state.token=null;state.sha={};updateConnection();setNotice('Disconnected. The draft remains in this tab only.','info')});
$('search').addEventListener('input',renderEntries);$('add').addEventListener('click',()=>select(null));$('editor-form').addEventListener('submit',publish);$('delete').addEventListener('click',deleteEntry);$('reset').addEventListener('click',()=>{if(canLeave()){setDirty(false);renderEditor()}});
$('backup').addEventListener('click',()=>{if(!state.data)return;const blob=new Blob([JSON.stringify(state.data,null,2)],{type:'application/json'});const u=URL.createObjectURL(blob);const a=el('a');a.href=u;a.download='portfolio-content-backup.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)});
window.addEventListener('beforeunload',e=>{if(state.dirty){e.preventDefault();e.returnValue=''}});
Promise.all([P.fetchJSON('profile.json'),P.fetchJSON('projects.json')]).then(([profile,projects])=>{validateData(profile,projects);state.data={profile,projects};updateConnection();navigate('overview',true)}).catch(e=>setNotice('Unable to load content: '+e.message+'. Ensure both JSON files are installed and served through a web server.','error'));
})();
