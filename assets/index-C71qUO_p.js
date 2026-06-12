(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const n of document.querySelectorAll('link[rel="modulepreload"]'))o(n);new MutationObserver(n=>{for(const s of n)if(s.type==="childList")for(const c of s.addedNodes)c.tagName==="LINK"&&c.rel==="modulepreload"&&o(c)}).observe(document,{childList:!0,subtree:!0});function r(n){const s={};return n.integrity&&(s.integrity=n.integrity),n.referrerPolicy&&(s.referrerPolicy=n.referrerPolicy),n.crossOrigin==="use-credentials"?s.credentials="include":n.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function o(n){if(n.ep)return;n.ep=!0;const s=r(n);fetch(n.href,s)}})();function x({onFile:e,rejection:t,onDismissRejection:r}){const o=document.createElement("section");o.className="dropzone",o.innerHTML=`
    <div class="dropzone__inner">
      <div class="dropzone__card${t?" is-rejected":""}" tabindex="0" role="button" aria-label="Upload a .docx file">
        <h1 class="dropzone__title">Drop a Word document to read it</h1>
        <p class="dropzone__subtitle">
          Open <strong>.docx</strong> files instantly in your browser. Nothing is uploaded —
          your file stays on your device.
        </p>
        <button class="btn" type="button" data-action="pick">Choose a file</button>
        <p class="dropzone__hint">or drag &amp; drop anywhere</p>
      </div>
      ${t?C(t):""}
    </div>
  `;const n=o.querySelector(".dropzone__card"),s=o.querySelector('[data-action="pick"]'),c=()=>{const a=document.createElement("input");a.type="file",a.accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",a.onchange=()=>{const p=a.files?.[0];p&&e(p)},a.click()};s.addEventListener("click",a=>{a.stopPropagation(),c()}),n.addEventListener("click",c),n.addEventListener("keydown",a=>{(a.key==="Enter"||a.key===" ")&&(a.preventDefault(),c())});const i=a=>{a.preventDefault(),n.classList.add("is-dragover")},l=()=>n.classList.remove("is-dragover"),d=a=>{a.preventDefault(),n.classList.remove("is-dragover");const p=a.dataTransfer?.files?.[0];p&&e(p)};window.addEventListener("dragover",i),window.addEventListener("dragleave",l),window.addEventListener("drop",d);const m=a=>{a.key==="Escape"&&t&&r&&(a.preventDefault(),r())};window.addEventListener("keydown",m),o.querySelector('[data-action="dismiss"]')?.addEventListener("click",()=>r?.());const u=new MutationObserver(()=>{document.body.contains(o)||(window.removeEventListener("dragover",i),window.removeEventListener("dragleave",l),window.removeEventListener("drop",d),window.removeEventListener("keydown",m),u.disconnect())});return u.observe(document.body,{childList:!0,subtree:!0}),t&&queueMicrotask(()=>s.focus()),o}function C(e){return`
    <div class="rejection" role="alert" aria-live="polite">
      <svg class="rejection__icon" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" stroke-width="1.5"/>
        <line x1="10" y1="6" x2="10" y2="11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="10" cy="14" r="0.9" fill="currentColor"/>
      </svg>
      <p class="rejection__message">${O(e)}</p>
      <button class="rejection__dismiss" type="button" data-action="dismiss" aria-label="Dismiss">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <line x1="4" y1="4" x2="12" y2="12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="12" y1="4" x2="4" y2="12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
    </div>
  `}function O(e){return e.replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t])}function f(e){const t=document.createElement("section");if(t.className="reader",e.status==="error")return t.appendChild(T(e.message,e.onRetry)),t;const r=document.createElement("article");if(r.className="reader__page",e.status==="loading")r.innerHTML=`
      <div class="status" role="status" aria-live="polite">
        <span class="spinner" aria-hidden="true"></span>
        <span>Reading <strong>${E(e.fileName)}</strong>…</span>
      </div>
    `;else{const o=document.createElement("div");o.className="doc",o.innerHTML=e.html,S(o),r.appendChild(o)}return t.appendChild(r),t}function T(e,t){const r=document.createElement("div");r.className="reader__error",r.setAttribute("role","alert"),r.innerHTML=`
    <svg class="reader__error-icon" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-width="2"/>
      <line x1="24" y1="14" x2="24" y2="27" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <circle cx="24" cy="34" r="1.8" fill="currentColor"/>
    </svg>
    <h2 class="reader__error-title">We couldn't read this document</h2>
    <p class="reader__error-message">${E(e)}</p>
    <button class="btn" type="button" data-action="retry">Try another file</button>
  `;const o=r.querySelector('[data-action="retry"]');return o.addEventListener("click",()=>t?.()),t&&queueMicrotask(()=>o.focus()),r}function S(e){e.querySelectorAll("table").forEach(t=>{if(t.parentElement?.classList.contains("table-scroll"))return;const r=document.createElement("div");r.className="table-scroll",t.replaceWith(r),r.appendChild(t)})}function E(e){return e.replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t])}function $({fileName:e,onReset:t,onOpen:r}){const o=document.createElement("header");return o.className="topbar",o.innerHTML=`
    <div class="topbar__brand">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect x="6" y="3" width="20" height="26" rx="2" fill="currentColor" opacity="0.08"/>
        <rect x="6" y="3" width="20" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/>
        <line x1="10" y1="10" x2="22" y2="10" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
        <line x1="10" y1="15" x2="22" y2="15" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
        <line x1="10" y1="20" x2="18" y2="20" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
      </svg>
      <span class="topbar__brand-label">
        <span class="topbar__brand-name">Doc Viewer</span>${e?`<span class="topbar__filename" title="${H(e)}">${k(e)}</span>`:""}
      </span>
    </div>
    <div class="topbar__actions">
      <button class="btn" data-action="open">Open file</button>
      ${e?'<button class="btn" data-action="reset">Close</button>':""}
    </div>
  `,o.querySelector('[data-action="open"]')?.addEventListener("click",r),o.querySelector('[data-action="reset"]')?.addEventListener("click",t),o}function k(e){return e.replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t])}function H(e){return k(e)}const M="(max-width: 640px)",P=24,N=80,q=6;function B(e){const t=window.matchMedia(M);let r=window.scrollY,o=!1,n=document.documentElement.scrollHeight,s=window.innerHeight;const c=()=>{n=document.documentElement.scrollHeight,s=window.innerHeight},i=()=>{o=!1;const p=window.scrollY,h=p-r;if(Math.abs(h)<q)return;const b=p<=P,_=p+s>=n-N,L=h>0&&!b&&!_;e.classList.toggle("is-hidden",L),r=p},l=()=>{o||(o=!0,requestAnimationFrame(i))};let d=!1;const m=()=>{d||(d=!0,r=window.scrollY,c(),window.addEventListener("scroll",l,{passive:!0}),window.addEventListener("resize",c,{passive:!0}))},u=()=>{d&&(d=!1,window.removeEventListener("scroll",l),window.removeEventListener("resize",c),e.classList.remove("is-hidden"))},a=p=>{p.matches?m():u()};return t.matches&&m(),t.addEventListener("change",a),()=>{t.removeEventListener("change",a),u()}}const D="modulepreload",z=function(e){return"/"+e},v={},y=function(t,r,o){let n=Promise.resolve();if(r&&r.length>0){document.getElementsByTagName("link");const c=document.querySelector("meta[property=csp-nonce]"),i=c?.nonce||c?.getAttribute("nonce");n=Promise.allSettled(r.map(l=>{if(l=z(l),l in v)return;v[l]=!0;const d=l.endsWith(".css"),m=d?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${l}"]${m}`))return;const u=document.createElement("link");if(u.rel=d?"stylesheet":D,d||(u.as="script"),u.crossOrigin="",u.href=l,i&&u.setAttribute("nonce",i),document.head.appendChild(u),d)return new Promise((a,p)=>{u.addEventListener("load",a),u.addEventListener("error",()=>p(new Error(`Unable to preload CSS for ${l}`)))})}))}function s(c){const i=new Event("vite:preloadError",{cancelable:!0});if(i.payload=c,window.dispatchEvent(i),!i.defaultPrevented)throw c}return n.then(c=>{for(const i of c||[])i.status==="rejected"&&s(i.reason);return t().catch(s)})};async function A(e){const[{default:t},{default:r}]=await Promise.all([y(()=>import("./mammoth-BSIIpraD.js").then(c=>c.m),[]),y(()=>import("./dompurify-CKWrWwPe.js"),[])]),o=await e.arrayBuffer(),n=await t.convertToHtml({arrayBuffer:o},{styleMap:["p[style-name='Title'] => h1.title:fresh","p[style-name='Subtitle'] => p.subtitle:fresh","p[style-name='Quote'] => blockquote:fresh"]});if(!n.value)throw new Error("This document appears to be empty.");return r.sanitize(n.value,{USE_PROFILES:{html:!0},ALLOWED_URI_REGEXP:/^(?:(?:https?|mailto|tel|data):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i})}const w=50*1024*1024;function R(e){let t={kind:"idle"},r=null;const o=()=>{r&&(r(),r=null),e.innerHTML="";const i=$({fileName:"fileName"in t?t.fileName:null,onReset:()=>n({kind:"idle"}),onOpen:c});switch(e.appendChild(i),t.kind){case"idle":e.appendChild(x({onFile:s,rejection:t.rejection,onDismissRejection:()=>n({kind:"idle"})}));break;case"loading":e.appendChild(f({status:"loading",fileName:t.fileName}));break;case"ready":e.appendChild(f({status:"ready",html:t.html})),r=B(i);break;case"error":e.appendChild(f({status:"error",message:t.message,onRetry:()=>n({kind:"idle"})}));break}},n=i=>{t=i,o()},s=async i=>{if(!F(i)){n({kind:"idle",rejection:`"${i.name}" isn't a .docx file. Only Word documents are supported right now.`});return}if(i.size>w){n({kind:"idle",rejection:`"${i.name}" is ${g(i.size)} — larger than the ${g(w)} in-browser limit. Try a smaller file.`});return}n({kind:"loading",fileName:i.name});try{const l=await A(i);n({kind:"ready",fileName:i.name,html:l})}catch(l){const d=l instanceof Error?l.message:"Could not read this document.";n({kind:"error",message:d})}},c=()=>{const i=document.createElement("input");i.type="file",i.accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",i.onchange=()=>{const l=i.files?.[0];l&&s(l)},i.click()};o()}function F(e){return e.name.toLowerCase().endsWith(".docx")||e.type==="application/vnd.openxmlformats-officedocument.wordprocessingml.document"}function g(e){return e<1024?`${e} B`:e<1024*1024?`${(e/1024).toFixed(1)} KB`:`${(e/(1024*1024)).toFixed(1)} MB`}R(document.getElementById("app"));
