/* Agency Nika funnel runtime (10.12.2026). One file per site, configured by window.NIKA_FUNNEL.
   - EU-only consent gate (same rules as etsy deploy-live-geoconsent-2026-12-09): region from browser timezone,
     unknown/UTC = EU (gate). Non-EU visitors: tracking loads without a click.
   - Tags: Meta pixel 4542645775980524, GA4 G-CLP2BGV3WL, GTM GTM-NJBG4BX6. Nothing fires before consent in the EU.
   - Form: POST JSON to the HighLevel/MakeBox inbound webhook with a source tag, 3 tries, local pending queue,
     sendBeacon on leave. Lead fires only after HTTP 2xx and only with consent. Then the inline Calendly
     (specific event only) opens; calendly.event_scheduled -> Schedule -> thank-you page.
   - window.__nikaEvents logs every tracking call (for QA). */
(function(){
"use strict";
var C=window.NIKA_FUNNEL||{};
var PIXEL_ID="4542645775980524", GA4_ID="G-CLP2BGV3WL", GTM_ID="GTM-NJBG4BX6";
var CONSENT_KEY="nika-analytics-consent";
/* xmas-audit preview: NO default endpoint. The old default was the "DC | Form submitted" webhook and must never be used here. TODO: set window.NIKA_FUNNEL.endpoint to the new Christmas-audit inbound webhook. */
var FORM_ENDPOINT=C.endpoint||"";
var LOG=window.__nikaEvents=window.__nikaEvents||[];
function log(k,n,p){ LOG.push({k:k,n:n,p:p||{},t:Date.now()}); }

/* ---- region + consent ---- */
window.NIKA_EU=(function(){
 try{
  var tz=(Intl.DateTimeFormat().resolvedOptions().timeZone||"");
  if(!tz) return true;
  if(/^(Europe|Arctic)\//.test(tz)) return true;
  if(/^Atlantic\/(Canary|Madeira|Azores|Reykjavik|Faroe|Faeroe|Jan_Mayen)$/.test(tz)) return true;
  if(/^Asia\/(Nicosia|Famagusta)$/.test(tz)) return true;
  if(/^Africa\/Ceuta$/.test(tz)) return true;
  if(/^America\/(Guadeloupe|Martinique|Cayenne|St_Barthelemy|Marigot)$/.test(tz)) return true;
  if(/^Indian\/(Reunion|Mayotte)$/.test(tz)) return true;
  if(/^(UTC|GMT|Etc\/|Universal|Zulu|UCT|WET|CET|MET|EET|GB|Eire|Iceland|Poland|Portugal)/.test(tz)) return true;
  return false;
 }catch(e){ return true; }
})();
window.nikaConsentState=function(){
 var v=null; try{ v=localStorage.getItem(CONSENT_KEY); }catch(e){}
 if(v==="accepted"||v==="declined") return v;
 return window.NIKA_EU?v:"accepted";
};
function consent(){ return window.nikaConsentState(); }
function setConsent(v){ try{ localStorage.setItem(CONSENT_KEY,v); }catch(e){} }

/* ---- attribution ---- */
var ATTR_KEYS=["utm_source","utm_medium","utm_campaign","utm_content","utm_term","utm_id","fbclid","gclid","gbraid","wbraid"];
var ATTR_KEY="nika-attr-"+(C.source||"site");
function readAttr(){ try{ return JSON.parse(sessionStorage.getItem(ATTR_KEY)||"{}")||{}; }catch(e){ return {}; } }
(function(){ var q=new URLSearchParams(location.search), st=readAttr(), ch=false;
 ATTR_KEYS.forEach(function(k){ var v=q.get(k); if(v){ st[k]=v.slice(0,300); ch=true; } });
 if(!st.landing_page){ st.landing_page=location.href.split("#")[0]; ch=true; }
 if(ch){ try{ sessionStorage.setItem(ATTR_KEY,JSON.stringify(st)); }catch(e){} } })();
function utmQS(){ var st=readAttr(), o=new URLSearchParams();
 ["utm_source","utm_medium","utm_campaign","utm_content","utm_term","utm_id"].forEach(function(k){ if(st[k]) o.set(k,st[k]); }); return o; }
function withUtm(url){ var u=new URL(url,location.href); utmQS().forEach(function(v,k){ if(!u.searchParams.get(k)) u.searchParams.set(k,v); }); return u.toString(); }
function getCookie(n){ var m=document.cookie.match(new RegExp("(?:^|; )"+n+"=([^;]*)")); return m?decodeURIComponent(m[1]):""; }
function ensureFbc(){ if(consent()!=="accepted") return getCookie("_fbc"); var c=getCookie("_fbc"); if(c) return c;
 var id=readAttr().fbclid; if(!id) return ""; c="fb.1."+Date.now()+"."+id;
 var dom=/(^|\.)agencynika\.com$/.test(location.hostname)?"; domain=.agencynika.com":"";
 document.cookie="_fbc="+encodeURIComponent(c)+"; path=/; max-age=7776000; SameSite=Lax"+dom; return c; }

/* ---- tags ---- */
window.dataLayer=window.dataLayer||[];
window.gtag=window.gtag||function(){ window.dataLayer.push(arguments); };
gtag("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied",functionality_storage:"denied",personalization_storage:"denied",security_storage:"granted",wait_for_update:500});
gtag("set","ads_data_redaction",true); gtag("set","url_passthrough",true);
var loaded=false;
function loadScript(src){ var s=document.createElement("script"); s.async=true; s.src=src; document.head.appendChild(s); }
function fb(ev,params,opts){ if(consent()!=="accepted"||!window.fbq) return; window.fbq("track",ev,params||{},opts||{}); log("fbq",ev,params); }
function ga(ev,params){ if(consent()!=="accepted") return; gtag("event",ev,params||{}); log("ga4",ev,params); }
function loadTracking(){
 if(loaded||C.noTracking) return; loaded=true;
 gtag("consent","update",{ad_storage:"granted",ad_user_data:"granted",ad_personalization:"granted",analytics_storage:"granted"});
 loadScript("https://www.googletagmanager.com/gtag/js?id="+GA4_ID);
 gtag("js",new Date()); gtag("config",GA4_ID,{cookie_domain:"auto",send_page_view:true,page_title:document.title,page_variant:C.variant||""});
 log("ga4","page_view",{});
 window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"}); loadScript("https://www.googletagmanager.com/gtm.js?id="+GTM_ID);
 !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");
 ensureFbc(); window.fbq("init",PIXEL_ID); fb("PageView");
 if(C.page==="landing") fb("ViewContent",{content_name:C.contentName||C.source,variant:C.variant||""});
 if(C.page==="thankyou"){ ga("booking_thankyou_view",{offer:C.offer}); }
 log("tags","loaded",{eu:window.NIKA_EU});
}
function denyTracking(){ gtag("consent","update",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied"}); log("tags","denied",{}); }
function banner(){
 var el=document.getElementById("consent-banner");
 if(!el){ el=document.createElement("div"); el.className="consent"; el.id="consent-banner"; el.hidden=true;
  el.innerHTML='<h2>Cookies</h2><p>Analytics and advertising stay off unless you accept. Reject keeps this page the same, with no analytics or advertising tags.</p><div class="row"><button type="button" class="cbtn ghost" id="consent-reject">Reject</button><button type="button" class="cbtn" id="consent-accept">Accept</button></div>';
  document.body.appendChild(el); }
 return el;
}
function initConsent(){
 if(C.noTracking) return; /* published preview: no banner, no tags */
 var st=consent(), el=banner();
 if(st==="accepted"){ el.hidden=true; loadTracking(); }
 else if(st==="declined"){ el.hidden=true; denyTracking(); }
 else { el.hidden=false; log("consent","gate_shown",{}); }
 document.getElementById("consent-accept").addEventListener("click",function(){ setConsent("accepted"); el.hidden=true; loadTracking(); });
 document.getElementById("consent-reject").addEventListener("click",function(){ setConsent("declined"); el.hidden=true; denyTracking(); });
}

/* ---- scroll + CTA ---- */
function initCtas(){
 document.querySelectorAll("[data-cta]").forEach(function(a){ a.addEventListener("click",function(){ ga("cta_click",{cta_id:a.getAttribute("data-cta"),offer:C.offer}); }); });
 document.querySelectorAll("a[data-cal]").forEach(function(a){ a.href=withUtm(C.calendly); });
 var seen=false, sec=document.getElementById(C.viewSection||"pricing");
 if(sec&&"IntersectionObserver" in window){ new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting&&!seen){ seen=true; ga("view_pricing",{offer:C.offer}); fb("ViewContent",{content_name:(C.contentName||C.source)+"_pricing"}); } }); },{threshold:.4}).observe(sec); }
}

/* ---- form -> webhook -> calendly -> thank-you ---- */
var PENDING="nika-pending-"+(C.source||"site");
function queue(p){ try{ var q=JSON.parse(localStorage.getItem(PENDING)||"[]"); q.push(p); localStorage.setItem(PENDING,JSON.stringify(q.slice(-10))); }catch(e){} }
async function flush(){ if(!FORM_ENDPOINT) return; var q; try{ q=JSON.parse(localStorage.getItem(PENDING)||"[]"); }catch(e){ q=[]; } if(!q.length) return; var left=[];
 for(var i=0;i<q.length;i++){ try{ var r=await fetch(FORM_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(q[i]),keepalive:true,signal:AbortSignal.timeout(8000)}); if(!(r.status>=200&&r.status<300)) left.push(q[i]); }catch(e){ left.push(q[i]); } }
 try{ localStorage.setItem(PENDING,JSON.stringify(left)); }catch(e){} }
async function send(p){ if(!FORM_ENDPOINT){ log("webhook","no_endpoint_TODO",{}); return false; } var tries=[7000,6000,6000];
 for(var i=0;i<tries.length;i++){ try{ var r=await fetch(FORM_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(p),keepalive:true,signal:AbortSignal.timeout(tries[i])}); log("webhook","status",{status:r.status,try:i+1}); if(r.status>=200&&r.status<300) return true; if(r.status>=400&&r.status<500) break; }catch(e){ log("webhook","error",{msg:String(e),try:i+1}); } }
 queue(p); return false; }
var sid="";
function calUrl(base,a){ var u=new URL(withUtm(base)); u.searchParams.set("embed_type","Inline"); u.searchParams.set("embed_domain",location.hostname||"agencynika.com");
 if(a.name) u.searchParams.set("name",a.name); if(a.email) u.searchParams.set("email",a.email);
 u.searchParams.set("utm_term",(u.searchParams.get("utm_term")||"")+(u.searchParams.get("utm_term")?"|":"")+"sid:"+sid);
 if(consent()==="accepted") u.searchParams.set("hide_gdpr_banner","1"); if(innerWidth<640) u.searchParams.set("hide_event_type_details","1"); return u.toString(); }
function thankYou(){ var u=new URL(C.thankyou||"thank-you/",location.href); u.searchParams.set("sid",sid); utmQS().forEach(function(v,k){ u.searchParams.set(k,v); }); return u.toString(); }
function initForm(){
 var form=document.querySelector("form[data-nika-form]"); if(!form) return;
 var started=false; form.addEventListener("input",function(){ if(!started){ started=true; ga("form_start",{offer:C.offer}); } });
 form.addEventListener("submit",async function(ev){
  ev.preventDefault(); if(!form.reportValidity()) return;
  var btn=form.querySelector("button[type=submit]"); if(btn){ btn.disabled=true; btn.dataset.t=btn.textContent; btn.textContent="Sending…"; }
  var fd=new FormData(form), a={}; fd.forEach(function(v,k){ a[k]=(typeof v==="string"?v.trim():v); });
  form.querySelectorAll("input[type=checkbox]").forEach(function(c){ a[c.name]=c.checked; });
  if(a.storeUrl&&!/^https?:\/\//i.test(a.storeUrl)) a.storeUrl="https://"+a.storeUrl;
  var test=/test\+/.test(a.email||"")||new URLSearchParams(location.search).get("nika_test")==="1";
  sid=(C.source||"lead")+"-"+Date.now()+"-"+Math.random().toString(36).slice(2,8);
  var route=(C.route?C.route(a):{qualified:true,tier:"",calendly:C.calendly});
  var st=readAttr(), cs=consent()==="accepted"?"accepted":"declined";
  var p={event:C.source+".form_submitted",form_type:C.formType||C.source,offer:C.offer,price:C.price||0,currency:"USD",
   source:C.source,variant:C.variant||"",niche:C.niche||"",tier:route.tier||"",qualified:!!route.qualified,submissionId:sid,submittedAt:new Date().toISOString(),
   page:location.href.split("#")[0],landing_page:st.landing_page||"",region:window.NIKA_EU?"eu":"non-eu",ctaId:"form",
   utm:{},fbp:cs==="accepted"?getCookie("_fbp"):"",fbc:cs==="accepted"?ensureFbc():"",fbclid:st.fbclid||"",gclid:st.gclid||"",
   consent:cs,test:test,tags:["src:"+C.source].concat(route.tags||[]).concat(test?["test-do-not-contact"]:[]),answers:a};
  ["utm_source","utm_medium","utm_campaign","utm_content","utm_term","utm_id"].forEach(function(k){ p.utm[k]=st[k]||""; p[k]=st[k]||""; });
  window.__nikaLastPayload=p;
  var ok=await send(p);
  if(ok){ fb("Lead",{content_name:C.contentName||C.source,variant:C.variant||"",tier:route.tier||""},{eventID:sid}); ga("generate_lead",{offer:C.offer,variant:C.variant||"",tier:route.tier||"",submissionId:sid});
   if(route.qualified){ ga("qualified_lead",{offer:C.offer,tier:route.tier||""}); } }
  if(typeof C.onDone==="function"){ try{ C.onDone(ok,p,!FORM_ENDPOINT); }catch(x){} }
  var box=document.getElementById("nika-cal"), fr=document.getElementById("nika-cal-frame"), op=document.getElementById("nika-cal-open"), msg=document.getElementById("nika-route-msg");
  if(msg&&route.message){ msg.innerHTML=route.message; msg.hidden=false; }
  var base=route.calendly||C.calendly;
  if(box&&fr){ fr.src=calUrl(base,a); var plain=new URL(withUtm(base)); plain.searchParams.set("name",a.name||""); plain.searchParams.set("email",a.email||""); if(op) op.href=plain.toString();
   form.hidden=true; box.hidden=false; box.scrollIntoView({behavior:"smooth",block:"start"}); log("calendly","shown",{url:fr.src}); }
  if(btn){ btn.disabled=false; btn.textContent=btn.dataset.t; }
 });
 window.addEventListener("message",function(e){
  if(!e.origin||!/^https:\/\/([a-z0-9-]+\.)?calendly\.com$/.test(e.origin)) return;
  var d=e.data; if(!d||typeof d.event!=="string"||d.event.indexOf("calendly.")!==0) return;
  if(d.event==="calendly.date_and_time_selected") ga("calendar_time_selected",{offer:C.offer});
  if(d.event==="calendly.event_scheduled"){ fb("Schedule",{content_name:C.contentName||C.source,variant:C.variant||""},{eventID:"sch-"+sid}); ga("booking_confirmed",{offer:C.offer,variant:C.variant||"",submissionId:sid});
   try{ sessionStorage.setItem("nika-booked-"+C.source,sid); }catch(x){}
   setTimeout(function(){ location.href=thankYou(); },1200); }
 });
 window.addEventListener("pagehide",function(){ try{ var q=JSON.parse(localStorage.getItem(PENDING)||"[]"); if(FORM_ENDPOINT&&q.length&&navigator.sendBeacon){ navigator.sendBeacon(FORM_ENDPOINT,new Blob([JSON.stringify(q[q.length-1])],{type:"text/plain;charset=UTF-8"})); } }catch(e){} });
 flush();
}
window.__nikaSimulateBooking=function(){ window.postMessage({event:"calendly.event_scheduled",payload:{test:true}},"*"); }; /* QA helper: only reacts to calendly.com origin, so this is a no-op outside QA */
function ready(f){ if(document.readyState!=="loading") f(); else document.addEventListener("DOMContentLoaded",f); }
ready(function(){ initConsent(); initCtas(); initForm(); });
window.__nikaThankYouUrl=thankYou;
})();
