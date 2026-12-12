import{a as _,f as b}from"../chunks/C7guY8kO.js";import{o as R}from"../chunks/CpMAfkHY.js";import{k as T,a2 as W,a4 as x,aq as L,ah as j,ai as F,a5 as $,a8 as y,a9 as g,aa as O,a6 as J,g as v,a7 as N,ar as A,b4 as B}from"../chunks/yyH59E7i.js";import{B as H,i as q}from"../chunks/Ch6PeIio.js";import{c as l,i as z,d as E,a as G}from"../chunks/B_dC8BLf.js";import{s as D}from"../chunks/BYZsBzCn.js";import{e as P,i as U}from"../chunks/CsLCLKvE.js";function K(r,e,...a){var t=new H(r);T(()=>{const o=e()??null;t.ensure(o,o&&(n=>o(n,...a)))},W)}const I="kiosk-error-reloads",C=[/ResizeObserver loop/i,/^Script error\.?$/i];let h=null;const Q=()=>{var r;return navigator.onLine||!!((r=navigator.serviceWorker)!=null&&r.controller)};function k(r){h||(console.warn(`[kiosk] reload requested: ${r}`),h=setInterval(()=>{z(l.reload.quietMs)||!Q()||(clearInterval(h),window.location.reload())},1e3))}function Y(){const{maxErrorReloads:r,errorWindowMs:e}=l.watchdog;try{const a=Date.now(),t=JSON.parse(sessionStorage.getItem(I)||"[]").filter(o=>a-o<e);if(t.length>=r)return!1;sessionStorage.setItem(I,JSON.stringify([...t,a]))}catch{}return!0}function V(){const r=e=>{C.some(a=>a.test(e))||Y()&&k(`error: ${e}`)};window.addEventListener("error",e=>r(String(e.message||""))),window.addEventListener("unhandledrejection",e=>{var a;return r(String(((a=e.reason)==null?void 0:a.message)??e.reason??""))})}function X(){const{stallMs:r,heartbeatMs:e}=l.watchdog,a=`
    let last = Date.now(), paused = false, fired = false;
    onmessage = (e) => { last = Date.now(); paused = e.data === "pause"; fired = false; };
    setInterval(() => {
      if (paused || fired || Date.now() - last < ${r}) return;
      fired = true;
      fetch(${JSON.stringify(window.location.origin+"/__kiosk/stalled")}, { method: "POST" }).catch(() => {});
    }, ${e});
  `;let t;try{t=new Worker(URL.createObjectURL(new Blob([a],{type:"text/javascript"})))}catch{return}let o=performance.now();setInterval(()=>{const n=performance.now();document.hidden?t.postMessage("pause"):(n-o>r&&k("main thread stalled"),t.postMessage("beat")),o=n},e),document.addEventListener("visibilitychange",()=>{o=performance.now(),t.postMessage(document.hidden?"pause":"beat")})}function Z(){const{everyHours:r,at:e}=l.reload,a=Date.now();let t=0;if(e){const[n,c]=e.split(":").map(Number),s=new Date;s.setHours(n,c,0,0),s.getTime()<=a+6e4&&s.setDate(s.getDate()+1),t=s.getTime()}if(r>0){const n=a+r*36e5;t=t?Math.min(t,n):n}if(!t)return;const o=setInterval(()=>{Date.now()<t||(clearInterval(o),k("scheduled"))},3e4)}let M=!1;function ee(){M||typeof window>"u"||(M=!0,l.watchdog.enabled&&(l.watchdog.reloadOnError&&V(),X()),Z())}var te=b('<span> </span><b class="svelte-9j9c2r"> </b>',1),re=b('<div class="debug svelte-9j9c2r"></div>');function ae(r,e){x(e,!0);const a=500;let t=L(j([]));R(()=>{let n={...E},c=performance.now(),s="—";const m=()=>s="serviceWorker"in navigator?navigator.serviceWorker.controller?"active":"none":"unsupported";m();const w=setInterval(()=>{const f=performance.now(),u=1e3/(f-c),i={...E},d=S=>Math.round((i[S]-n[S])*u),p=performance.memory;m(),F(t,[["state",i.state],["fps loop",d("frames")],["fps sway",d("idleFrames")],["draws/s",d("draws")],["physics steps/s",d("steps")],["bodies",i.bodies],["awake bodies",i.awake],["rain",i.raining?"on":"off"],["machine",i.machine],["dpr canvas",`${i.dpr} (max ${l.maxDpr})`],["last input",`${Math.round(G()/1e3)} s ago`],["heap",p?`${(p.usedJSHeapSize/1048576).toFixed(1)} / ${(p.totalJSHeapSize/1048576).toFixed(1)} MB`:"n/a"],["network",navigator.onLine?"online":"offline"],["service worker",s]],!0),n=i,c=f},a);return()=>clearInterval(w)});var o=re();P(o,21,()=>v(t),U,(n,c)=>{var s=A(()=>B(v(c),2));let m=()=>v(s)[0],w=()=>v(s)[1];var f=te(),u=$(f),i=y(u,!0);g(u);var d=O(u),p=y(d,!0);g(d),J(()=>{D(i,m()),D(p,w())}),_(n,f)}),g(o),_(r,o),N()}var oe=b("<!> <!>",1);function ue(r,e){x(e,!0);const a=`
          _''''_
          # @  '_
#_________#   %%%%
#              %%%%%
#                %%
'_                 #
 '_               _'
   '__          __'
      '%%''''%%'
       %%%%  %%%%

Designed and coded with love by Giacomo Nanni.
https://giacomo.website
`;R(()=>{console.log("%c%s","font-family: monospace; line-height: 1.2",a),ee(),"serviceWorker"in navigator&&navigator.serviceWorker.register("/service-worker.js").catch(()=>{})});var t=oe(),o=$(t);K(o,()=>e.children);var n=O(o,2);{var c=s=>{ae(s,{})};q(n,s=>{l.debug&&s(c)})}_(r,t),N()}export{ue as component};
