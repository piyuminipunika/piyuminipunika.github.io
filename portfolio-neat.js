'use strict';
(() => {
const P=Portfolio,{$,arr,str,el,safe,link,image,append,formatDate}=P;
const dialog=$('detail-dialog'), content=$('dialog-content');
let projects=[],active='all';
const categories={robotics:'Robotics',hardware:'Hardware',ml:'Machine learning',research:'Research',software:'Software'};
function text(id,v){$(id).textContent=str(v)}
function bindLink(id,v){const a=$(id),url=safe(v);a.hidden=!url;if(url){a.href=url;a.target='_blank';a.rel='noopener noreferrer'}}
function tags(values){const n=el('div','tags');arr(values).forEach(v=>n.append(el('span','tag',v)));return n}
function galleryPhotos(paths,title){const n=el('div','dialog-gallery');arr(paths).filter(x=>safe(x)).forEach((src,i)=>{const a=link('',src,'gallery-photo');const img=image(src,title+' — image '+(i+1));if(a&&img){a.append(img);n.append(a)}});return n;}
const lab='https://piyuminipunika.github.io/ROS2-Robot-Path-Planning-Algorithms/';
function projectOptions(p){
 const robo=/robo\s*path|ROS2-Robot-Path-Planning-Algorithms/i.test([p.title,p.github,p.video].join(' '));
 return {site:safe(p.liveSite,false)||(robo?lab:''),label:(p.liveLabel||(robo?'Launch Interactive Lab':'Live website'))+' ↗',embed:/^yes$/i.test(p.embedSite||'')||(robo&&!p.embedSite&&!p.liveSite)};
}
function projectMedia(p){
 const {site,label,embed}=projectOptions(p);
 if(site)append(content,link(label,site,'button primary'));
 if(site&&embed){
 const b=el('button','button secondary','Preview website');b.type='button';
 b.onclick=()=>{const f=el('iframe','site-frame');f.title=p.title;f.setAttribute('sandbox','allow-scripts');f.referrerPolicy='no-referrer';f.src=site;b.replaceWith(f)};
 content.append(b);
 }
 const grid=el('div','demo-grid');
 const urls=new Set([p.video,...str(p.extraDemos).split(/\s+/)].map(u=>safe(u)).filter(u=>u&&u!==site));
 urls.forEach(u=>{
 const box=el('div','demo-box');
 if(/\.(mp4|webm|mov)([?#]|$)|^https:\/\/github\.com\/user-attachments\/assets\//i.test(u)){
 const v=el('video');v.controls=true;v.playsInline=true;v.preload='none';v.src=u;v.onerror=()=>v.remove();v.onplay=()=>grid.querySelectorAll('video').forEach(other=>{if(other!==v)other.pause()});box.append(v);
 }
 append(box,link('Open demo '+(grid.childElementCount+1)+' ↗',u));grid.append(box)
 });
 if(grid.childElementCount)content.append(grid);
}
dialog.addEventListener('close',()=>content.replaceChildren());
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const observer=new IntersectionObserver(entries=>entries.forEach(({target:v,isIntersecting})=>{
 if(isIntersecting&&!motion.matches)v.play().catch(()=>v.hidden=true);else v.pause();
}));
function openDetail(record,kind){
  text('dialog-title',record.title||'Details');content.replaceChildren();
  const visual=image(record.image,record.imageAlt||record.title,'dialog-cover');
  if(visual)content.append(visual);
  if(kind==='project')projectMedia(record);
  const meta=[record.organization||record.issuer||record.label,record.status||record.result,formatDate(record.date)].filter(Boolean).join(' · ');
  if(meta)content.append(el('p','kicker',meta));
  if(record.description)content.append(el('p','detail-lead',record.description));
  if(record.details)content.append(el('p','detail-text',record.details));
  if(record.credentialId)content.append(el('p','record-meta','Credential ID: '+record.credentialId));
  if(record.imageCaption)content.append(el('p','record-meta',record.imageCaption));
  const tech=record.technologies||record.tags;if(arr(tech).length)content.append(tags(tech));
  if(arr(record.gallery).length)content.append(galleryPhotos(record.gallery, record.title));
  const links=el('div','detail-links');
  append(links,link('GitHub repository ↗',record.github,'button primary'),link('Watch demonstration ↗',kind==='project'?'':record.video,'button secondary'),link('Verify credential ↗',record.credentialUrl,'button primary'),link('View certificate / evidence ↗',record.certificate,'button secondary'),link('More information ↗',record.url,'button secondary'));
  arr(record.links).forEach(l=>append(links,link(l.label||'Open link ↗',l.url,'button secondary')));
  if(links.childElementCount)content.append(links);
  if(kind==='gallery' && visual)append(content,link('Open original ↗',record.image,'text-link'));
  dialog.showModal();
}
$('close-dialog').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
function detailButton(label,record,kind,cls='text-link'){const b=el('button',cls,label);b.type='button';b.addEventListener('click',()=>openDetail(record,kind));return b}
function projectCard(p){
  const card=el('article','project-card');const visual=el('button','project-visual');visual.type='button';visual.setAttribute('aria-label','View '+p.title);visual.addEventListener('click',()=>openDetail(p,'project'));
  const img=image(p.image,p.imageAlt||p.title);
  if(img)visual.append(img);else visual.append(el('span','image-fallback',p.label||'Project'));
  visual.append(el('span','corner-arrow','↗'));
  if(safe(p.coverClip,false)&&!motion.matches&&!navigator.connection?.saveData){
 const v=el('video','cover-motion');v.muted=true;v.loop=true;v.playsInline=true;v.preload='none';v.src=p.coverClip;v.onplaying=()=>v.classList.add('ready');v.onerror=()=>v.remove();visual.append(v);observer.observe(v);
 }
 if(p.description){
 const overlay=el('span','summary-layer',p.description);visual.append(overlay);
 const info=el('button','summary-toggle','Info');info.type='button';info.setAttribute('aria-label','Show summary for '+p.title);
 const show=on=>{card.classList.toggle('summary-on',on);info.setAttribute('aria-expanded',on);info.textContent=on?'Close':'Info'};
 show(false);info.onclick=()=>show(!card.classList.contains('summary-on'));card.append(info);
 card.onfocusout=e=>{if(!card.contains(e.relatedTarget))show(false)};
 visual.onkeydown=e=>{if(e.key==='Escape')visual.blur()};
 }
 const body=el('div','project-body');const meta=el('div','project-meta');append(meta,el('span','category-label',p.label||arr(p.category).map(x=>categories[x]||x).join(' · ')),p.status?el('span','status',p.status):null);
  append(body,meta,el('h3','',p.title),tags(arr(p.technologies).length>3?[...p.technologies.slice(0,3),"+"+(p.technologies.length-3)]:p.technologies));
  const actions=el('div','project-actions');const opt=projectOptions(p);append(actions,link(opt.label,opt.site,'text-link launch'),detailButton('Project details →',p,'project'),link('Code ↗',p.github));
  append(body,actions);append(card,visual,body);return card;
}
function renderProjects(){
  const root=$('projects');root.replaceChildren();
  const filtered=projects.filter(p=>active==='all'||arr(p.category).includes(active));
  observer.disconnect();
  filtered.sort((a,b)=>Number(a.sortRank||Infinity)-Number(b.sortRank||Infinity));
  filtered.forEach(p=>root.append(projectCard(p)));
  if(!filtered.length)root.append(el('p','empty-state','No projects in this category yet.'));
  text('project-count',filtered.length+' '+(filtered.length===1?'project':'projects'));
  $('filters').querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b.dataset.category===active);b.setAttribute('aria-pressed',b.dataset.category===active)});
}
function initProjects(data){
  projects=arr(data.projects);const available=[...new Set(projects.flatMap(p=>arr(p.category)))];
  const filters=$('filters');filters.replaceChildren();
  ['all',...available].forEach(k=>{const b=el('button','filter',k==='all'?'All projects':categories[k]||k);b.dataset.category=k;b.type='button';b.addEventListener('click',()=>{active=k;renderProjects()});filters.append(b)});
  renderProjects();
}
function recordCard(r,kind){
  const card=el('article','record-card'); const photo=image(r.image,r.title);
  if(photo){const b=el('button','record-photo');b.type='button';b.append(photo);b.setAttribute('aria-label','View '+r.title);b.addEventListener('click',()=>openDetail(r,kind));card.append(b)}
  const block=el('div','record-body');const meta=[r.organization||r.issuer,formatDate(r.date)].filter(Boolean).join(' · ');
  if(meta)block.append(el('p','record-meta',meta));
  block.append(el('h4','',r.title));
  if(r.result||r.status)block.append(el('span','record-status',r.result||r.status));
  if(r.description)block.append(el('p','card-description',r.description));
  const actions=el('div','record-actions');
  append(actions,link('Verify ↗',r.credentialUrl),link('Certificate ↗',r.certificate),detailButton('View details →',r,kind));block.append(actions);
  card.append(block);return card;
}
function renderProfile(data){
  const p=data.profile||{}; const name=p.name||'Piyumi Nipunika';
  text('brand-name',name);text('footer-name',name);text('location',p.location);text('role',p.role);text('headline',p.headline);text('intro',p.intro);text('university',p.university);text('about-university',p.university);text('education',p.education);text('about-text',p.about);
  const initials=name.trim().split(/\s+/).filter(Boolean).slice(0,2).map(x=>x.charAt(0).toUpperCase()).join('')||'PN';
  text('hero-name',name);text('profile-initials',initials);text('brand-initials',initials);
  const heroImg=$('hero-image');const portrait=safe(p.portrait);
  heroImg.hidden=!portrait;$('profile-initials').hidden=!!portrait;
  if(portrait){heroImg.src=portrait;heroImg.alt=name;heroImg.addEventListener('error',()=>{heroImg.hidden=true;$('profile-initials').hidden=false},{once:true});}
  bindLink('hero-github',p.github);bindLink('hero-cv',p.resume);
  const research=$('research-list');research.replaceChildren();arr(data.research).forEach(r=>{
    const card=el('article','research-card');const top=el('div','research-card-top');append(top,el('span','status',r.status||'Research'));card.append(top);
    append(card,el('p','record-meta',r.organization),el('h3','',r.title),el('p','card-description',r.description),tags(r.tags),detailButton('Research details →',r,'research'));
    research.append(card);
  });if(!research.children.length)research.append(el('p','empty-state','Research updates will appear here.'));
  for(const key of ['achievements','certificates']){
    const root=$(key);root.replaceChildren();arr(data[key]).forEach(r=>root.append(recordCard(r,key)));
    if(!root.childElementCount)root.append(el('div','empty-state',key==='achievements'?'No achievements published yet.':'No certificates published yet.'));
  }
  const skills=$('skill-grid');skills.replaceChildren();arr(data.skills).forEach(s=>{const n=el('article','skill-card');append(n,el('h3','',s.title),tags(s.items));skills.append(n)});
  const gallery=$('gallery-grid');gallery.replaceChildren();arr(data.gallery).filter(r=>safe(r.image)).forEach(r=>{const b=el('button','photo-tile');b.type='button';append(b,image(r.image,r.title),el('span','',r.title));b.addEventListener('click',()=>openDetail(r,'gallery'));gallery.append(b)});
  $('gallery').hidden=!gallery.children.length;$('nav-gallery').hidden=$('gallery').hidden;
  const learning=$('learning');learning.replaceChildren();if(arr(data.learning).length){const left=el('div');append(left,el('h3','','Notes & experiments'));const right=el('div','learning-links');arr(data.learning).forEach(l=>{const a=link('',l.url,'learning-link');if(a){append(a,el('strong','',l.title+' ↗'),el('span','',l.description));right.append(a)}});append(learning,left,right);learning.hidden=!right.childElementCount;}
  const contact=$('contact-links');contact.replaceChildren();append(contact,link('GitHub profile ↗',p.github,'button primary'),link('LinkedIn ↗',p.linkedin,'button secondary'),link('View CV ↗',p.resume,'button secondary'));
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(p.email))){const a=el('a','button secondary','Email me ↗');a.href='mailto:'+p.email;contact.append(a)}
}
$('year').textContent=new Date().getFullYear();
const menu=$('menu');menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-expanded',String(!open));$('navigation').classList.toggle('open',!open)});
$('navigation').addEventListener('click',e=>{if(e.target.closest('a')){menu.setAttribute('aria-expanded','false');$('navigation').classList.remove('open')}});
function theme(mode){document.documentElement.dataset.theme=mode;$('theme').setAttribute('aria-label','Switch to '+(mode==='dark'?'light':'dark')+' mode');try{localStorage.setItem('portfolio-theme',mode)}catch{}}
let initial='light';try{initial=localStorage.getItem('portfolio-theme')||'light'}catch{}theme(initial==='dark'?'dark':'light');
$('theme').addEventListener('click',()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
function failed(e){$('load-error').hidden=false;$('load-error').textContent=e.message+'. Refresh after GitHub Pages deploys.'}
P.fetchJSON('projects.json').then(initProjects).catch(e=>{failed(e);$('projects').replaceChildren(el('p','empty-state','Projects could not be loaded.'))});
P.fetchJSON('profile.json').then(renderProfile).catch(failed);
})();
