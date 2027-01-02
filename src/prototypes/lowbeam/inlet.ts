// Render the same frame in the library and in the single-file edition. The
// latter can start decoding the photograph before it even parses the game.
export function inlet(still:string,face:string){
 return `<div class="lb-inlet" role="status" aria-label="Opening Lowbeam">
 <style>
 @font-face{font-family:QuayIntro;src:url("${face}") format("woff2");font-weight:700;font-display:swap}
 .lb-inlet{position:absolute;inset:0;z-index:30;overflow:hidden;isolation:isolate;container:arrival / size;background:#090d12;color:#f6f5ed;font:700 15px/1 QuayIntro,Arial,sans-serif;transition:opacity .29s ease-in;user-select:none}
 .lb-inlet *{box-sizing:border-box}
 .lb-inlet img{width:100%;height:100%;display:block;object-fit:cover;object-position:44% 48%;transform-origin:34% 50%;animation:quay-approach 18s ease-in-out infinite alternate}
 .lb-inlet::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(103deg,#070a1000 37%,#080b1196 68%,#06090ee6),linear-gradient(to top,#060a11b0,transparent 44%)}
 .lb-inlet>div{position:absolute;z-index:2;width:32cqw;right:7cqw;bottom:13cqh;display:grid;line-height:1}
 .lb-inlet strong{font-size:6.85cqw;letter-spacing:-.084em;line-height:1.3;transform:scaleY(1.12) skewX(-17deg);transform-origin:left;white-space:nowrap;margin-right:.1em}
 .lb-inlet em{color:#eeff94;font-style:normal}
 .lb-inlet small,.lb-inlet span{display:flex;align-items:center;text-transform:uppercase;letter-spacing:.14em;font-size:clamp(10px,.95cqw,18px);gap:1em}
 .lb-inlet small::after{content:"";flex:1;background:#f6f5ed66;height:1px}
 .lb-inlet b{color:#10140c;background:#eeff94;padding:.32em .38em .21em .47em}
 .lb-inlet span{color:#c9d0ce;font-size:clamp(10px,.86cqw,16px);margin-top:.6em}
 .lb-inlet i{display:block;height:3px;overflow:hidden;background:#d5e1d430;margin-top:1.05em;position:relative}
 .lb-inlet i::before{content:"";display:block;height:100%;background:#eaff8f;transform-origin:left;transform:scaleX(var(--loaded,.025));transition:transform .4s ease-out}
 .lb-inlet i::after{content:"";position:absolute;inset:0 auto 0 0;width:46%;background:linear-gradient(to right,transparent,#ffffdc,transparent);animation:quay-seek 1.65s ease-in-out infinite}
 .lb-inlet.lb-depart{opacity:0;pointer-events:none}
 @keyframes quay-approach{to{transform:scale(1.125)}}
 @keyframes quay-seek{from{transform:translateX(-103%)}to{transform:translateX(220%)}}
 @container arrival (max-aspect-ratio: 1.16){
   .lb-inlet::before{background:linear-gradient(to top,#080c12 0%,#06090fc9 23%,transparent 62%)}
   .lb-inlet>div{bottom:max(10cqh,env(safe-area-inset-bottom));width:min(80cqw,51cqh);right:auto;left:9cqw}
   .lb-inlet strong{font-size:min(17.15cqw,10.92cqh)}
   .lb-inlet img{object-position:42% 48%}
 }
 @media(prefers-reduced-motion:reduce){.lb-inlet,.lb-inlet img,.lb-inlet i::before,.lb-inlet i::after{transition:none;animation:none}}
 </style>
 <img fetchpriority="high" alt="" src="${still}">
 <div><small><b>06</b>North Quay</small><strong>LOW<em>BEAM</em></strong><span data-startup>North Quay · Loading</span><i aria-hidden="true"></i></div></div>`;
}
