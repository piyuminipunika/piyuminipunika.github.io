'use strict';
window.Portfolio = (() => {
  const $ = id => document.getElementById(id);
  const arr = v => Array.isArray(v) ? v : [];
  const str = v => typeof v === 'string' ? v : '';
  const el = (tag, cls, value) => { const n = document.createElement(tag); if(cls)n.className=cls; if(value!==undefined)n.textContent=String(value);return n; };
  const safe = (value, local=true) => {
    const v=str(value).trim();
    if(local && /^assets\/[\w.\/-]+$/i.test(v) && !v.split('/').some(x=>x==='..'||x==='.') && !v.includes('//')) return v;
    try {const u=new URL(v);if(u.protocol==='https:' && !u.username && !u.password)return u.href;} catch {}
    return '';
  };
  const link = (label,url,cls='text-link',local=true) => { const href=safe(url,local);if(!href)return null;const a=el('a',cls,label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a; };
  const image = (src,alt,cls='')=>{const v=safe(src);if(!v)return null;const n=el('img',cls);n.src=v;n.alt=alt||'';n.loading='lazy';n.decoding='async';return n;};
  const append = (parent,...items)=>{items.filter(Boolean).forEach(x=>parent.append(x));return parent;};
  const formatDate = v=>{if(!v)return '';if(/^\d{4}-\d{2}-\d{2}$/.test(v)||/^\d{4}-\d{2}$/.test(v)){const d=new Date(v.length===7?v+'-01T00:00:00Z':v+'T00:00:00Z');if(!Number.isNaN(+d))return d.toLocaleDateString('en',{year:'numeric',month:'short',...(v.length===10?{day:'numeric'}:{}),timeZone:'UTC'});}return v;};
  const wordList = v => str(v).split(',').map(x=>x.trim()).filter(Boolean);
  const fetchJSON = async path=>{const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw new Error('Unable to load '+path+' ('+r.status+')');return r.json();};
  const clone = v=>JSON.parse(JSON.stringify(v));
  const uniqueId = ()=> (globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
  return {$,arr,str,el,safe,link,image,append,formatDate,wordList,fetchJSON,clone,uniqueId};
})();
