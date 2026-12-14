/* Generated report figures: self-contained SVG previews and embedded PNG exports. */
(() => {
  'use strict';
  const SVG='http://www.w3.org/2000/svg';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const encode=s=>{const bytes=new TextEncoder().encode(s);let binary='';for(let n=0;n<bytes.length;n+=8192)binary+=String.fromCharCode(...bytes.subarray(n,n+8192));return btoa(binary);};
  const decode=s=>new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)));
  const pathOf=s=>String(s).trim().replace(/^<|>$/g,'').replace(/\\/g,'/').replace(/^(?:\.\/)+/,'');
  const sourceCache=new Map(), rasterCache=new Map();
  function cache(map,key,value){if(map.size>=12)map.delete(map.keys().next().value);map.set(key,value);return value;}
  function resolve(raw) {
    const assets=new Map(), locations=new Map(), consumed=new Set(), referenced=new Set(),shownOrphans=new Set();
    const references=[...new Set(raw.flatMap(b=>typeof b.text==='string'?[...b.text.matchAll(/!\[[^\]]*\]\(([^\s)]+\.svg)\)/g)].map(m=>pathOf(m[1])):[]))].filter(path=>!/^(?:[a-z]+:|\/\/)/i.test(path));
    const namedPath=value=>{
      const path=pathOf(value),matches=references.filter(ref=>ref===path || ref.split('/').pop()===path.split('/').pop());
      return matches.length===1?matches[0]:path;
    };
    const firstHeading=raw.findIndex(b=>b.type==='heading');
    raw.forEach((b,i)=>{
      if(b.type!=='code' || !/^\s*(?:<\?xml[^?]*\?>\s*)?<svg[\s>]/i.test(b.text))return;
      const heading=raw[i-1], named=heading?.type==='heading' && /^(?:별첨|부록|첨부|SVG|그림\s*원본)\s*[:：]/i.test(heading.text)
        ? heading.text.match(/`?([^\s`]+\.svg)`?/i)?.[1]:null;
      let nearby='';
      if(!named)for(let j=i-1;j>=0;j--) {
        if(raw[j].type==='code' && /^\s*(?:<\?xml[^?]*\?>\s*)?<svg[\s>]/i.test(raw[j].text))break;
        const candidates=[...(raw[j].text||'').matchAll(/([^\s`"'<>()[\]]+\.svg)\b/gi)].map(m=>m[1]);
        if(candidates.length){nearby=candidates[0];break;}
      }
      const path=namedPath(named || nearby || (references.length===1 && raw.filter(v=>v.type==='code'&&/^\s*(?:<\?xml[^?]*\?>\s*)?<svg[\s>]/i.test(v.text)).length===1?references[0]:'assets/generated-figure-'+(assets.size+1)+'.svg'));
      const asset={path,svg:b.text.trim(),title:'생성된 도식',index:i,heading:named?i-1:null};
      if(assets.has(path) && assets.get(path).svg!==asset.svg)asset.error='같은 이름으로 서로 다른 SVG가 제공되었습니다.';
      if(asset.error)assets.get(path).error=asset.error;
      assets.set(path,asset);locations.set(i,asset);
    });
    const image=(alt,path)=>{
      const normalized=pathOf(path);
      let asset=assets.get(normalized);
      if(!asset && /^data:image\/svg\+xml;base64,/i.test(path)) {
        try{asset={path:'assets/embedded-figure-'+(assets.size+1)+'.svg',svg:decode(path.split(',')[1]),title:alt};assets.set(asset.path,asset);}catch{asset={path:normalized,error:'SVG 이미지 데이터를 읽을 수 없습니다.'};}
      }
      if(asset){referenced.add(asset.path);return {type:'image',asset,alt:alt || asset.title,path:asset.path};}
      return {type:'image',alt,path:normalized,asset:{path:normalized,error:'보고서에서 이 이미지의 SVG 원본을 찾을 수 없습니다.'}};
    };
    const converted=raw.map((b,i)=>{
      if(locations.has(i))return null;
      if(!['paragraph','list','quote'].includes(b.type))return [b];
      // Omit the obsolete generation preface used by older model responses.
      if(i<firstHeading && /SVG/i.test(b.text) && /(?:직접\s*첨부할\s*수\s*없|수동|저장하면)/.test(b.text) && [...assets.keys()].some(path=>b.text.includes(path)))return [];
      if(b.type==='paragraph' && /^(?:아래|위|다음|이)\s*(?:SVG\s*)?(?:코드|그림|도식|파일)/i.test(b.text) && /저장(?:하면|한\s*뒤|해|하)|직접\s*삽입/.test(b.text) && [...assets.keys()].some(path=>b.text.includes(path.split('/').pop())))return [];
      const regex=/!\[([^\]]*)\]\(([^\s)]+)\)/g, parts=[];let end=0;
      for(const match of b.text.matchAll(regex)) {
        if(match.index>end)parts.push({...b,text:b.text.slice(end,match.index)});
        parts.push(image(match[1],match[2]));end=match.index+match[0].length;
      }
      if(parts.length){if(end<b.text.length)parts.push({type:'paragraph',text:b.text.slice(end)});return parts;}
      // Older editors converted image Markdown into "caption (./assets/name.svg)".
      const legacy=/^(.+?)\s+\(([^\s()]+\.svg)\)\s*$/.exec(b.text);
      if(legacy && assets.has(pathOf(legacy[2])))return [image(legacy[1],legacy[2])];
      return [b];
    });
    for(const asset of locations.values())if(referenced.has(asset.path) && asset.heading!==null)consumed.add(asset.heading);
    return converted.flatMap((parts,i)=>{
      if(consumed.has(i))return [];
      if(parts)return parts;
      const asset=locations.get(i);
      if(referenced.has(asset.path) || shownOrphans.has(asset.path))return [];
      shownOrphans.add(asset.path);return [{type:'image',path:asset.path,alt:asset.title,asset}];
    });
  }
  const number=/^-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?(?:px|pt|em|%|mm|cm|in)?$/i;
  const color=s=>/^(?:none|transparent|currentColor|[a-z]+|#[\da-f]{3,8}|rgba?\([\d.,%\s]+\)|url\(#[a-z_][\w:.-]*\))$/i.test(s);
  const cssProps=new Set(['fill','stroke','color','font-family','font-size','font-weight','font-style','text-anchor','dominant-baseline','opacity','fill-opacity','stroke-opacity','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','stroke-miterlimit','marker-start','marker-mid','marker-end','letter-spacing','vector-effect']);
  function declarations(text) {
    if(/[@\\]/.test(text))throw new Error('SVG에 외부 스타일 또는 지원하지 않는 스타일 구문이 있습니다.');
    return text.split(';').map(entry=>{
      const colon=entry.indexOf(':');if(colon<0)return '';
      const name=entry.slice(0,colon).trim().toLowerCase(),value=entry.slice(colon+1).trim();
      if(!cssProps.has(name))return '';
      let valid;
      if(['fill','stroke','color'].includes(name))valid=color(value);
      else if(name.startsWith('marker-'))valid=/^url\(#[a-z_][\w:.-]*\)$/i.test(value);
      else if(name==='font-family')valid=/^[\w\s,"'\-\u0080-\uffff]+$/.test(value);
      else if(name==='stroke-dasharray')valid=/^(?:none|[\d.,\s]+)$/.test(value);
      else valid=number.test(value)||/^[a-z-]+$/i.test(value);
      if(!valid)throw new Error('SVG 스타일 값에 외부 참조 또는 지원하지 않는 내용이 있습니다.');
      return name+':'+value;
    }).filter(Boolean).join(';');
  }
  function sanitize(asset) {
    if(asset.error)throw new Error(asset.error);
    if(sourceCache.has(asset.svg))return sourceCache.get(asset.svg);
    if(!asset.svg || asset.svg.length>2000000 || /<!DOCTYPE|<!ENTITY/i.test(asset.svg))throw new Error('SVG 원본의 크기 또는 XML 선언을 확인하세요.');
    if(typeof DOMParser!=='function')throw new Error('이 환경에서는 SVG를 검사할 수 없습니다. 브라우저에서 문서를 내려받으세요.');
    const doc=new DOMParser().parseFromString(asset.svg,'image/svg+xml'),root=doc.documentElement;
    if(doc.getElementsByTagName('parsererror').length || root.localName!=='svg' || root.namespaceURI!==SVG)throw new Error('SVG 원본의 XML 형식이 올바르지 않습니다.');
    const allowed=new Set(['svg','g','defs','rect','ellipse','circle','line','polyline','polygon','path','text','tspan','title','desc','style','linearGradient','radialGradient','stop','marker','clipPath']);
    const numeric=new Set(['x','y','x1','y1','x2','y2','dx','dy','cx','cy','r','rx','ry','width','height','refX','refY','markerWidth','markerHeight','offset','stroke-width','stroke-miterlimit','font-size','letter-spacing','opacity','fill-opacity','stroke-opacity','stop-opacity']);
    const plain=new Set(['text-anchor','dominant-baseline','font-weight','font-style','stroke-linecap','stroke-linejoin','fill-rule','clip-rule','markerUnits','gradientUnits','spreadMethod','clipPathUnits','preserveAspectRatio','vector-effect','role','aria-label','aria-labelledby','aria-describedby']);
    const nodes=[root,...root.getElementsByTagName('*')];
    if(nodes.length>10000)throw new Error('SVG의 도형 수가 너무 많습니다.');
    for(const node of nodes) {
      if(node.namespaceURI!==SVG || !allowed.has(node.localName))throw new Error('SVG에서 지원하지 않는 요소입니다: '+node.localName);
      for(const a of [...node.attributes]) {
        const name=a.name,value=a.value.trim();let valid=false;
        if(/^on/i.test(name)||/href/i.test(name))throw new Error('SVG의 실행 코드와 외부 파일 참조는 허용되지 않습니다.');
        if(name==='xmlns')valid=value===SVG;
        else if(name==='id')valid=/^[a-z_][\w:.-]*$/i.test(value);
        else if(name==='class')valid=/^[\w\s-]*$/.test(value);
        else if(name==='style'){node.setAttribute('style',declarations(value));continue;}
        else if(['fill','stroke','color','stop-color'].includes(name))valid=color(value);
        else if(numeric.has(name))valid=number.test(value);
        else if(plain.has(name))valid=/^[\w\s:.-]+$/.test(value);
        else if(name==='font-family')valid=/^[\w\s,"'\-\u0080-\uffff]+$/.test(value);
        else if(name==='viewBox')valid=value.split(/[\s,]+/).length===4 && value.split(/[\s,]+/).every(x=>Number.isFinite(Number(x)));
        else if(name==='d')valid=/^[MmZzLlHhVvCcSsQqTtAa\deE+.,\s-]+$/.test(value);
        else if(name==='points')valid=/^[\deE+.,\s-]+$/.test(value);
        else if(name==='transform'||name==='gradientTransform')valid=/^(?:(?:matrix|translate|scale|rotate|skewX|skewY)\([\deE+.,\s-]+\)\s*)+$/.test(value);
        else if(name==='stroke-dasharray')valid=/^(?:none|[\d.,\s]+)$/.test(value);
        else if(['marker-start','marker-mid','marker-end','clip-path'].includes(name))valid=/^url\(#[a-z_][\w:.-]*\)$/i.test(value);
        else if(name==='orient')valid=/^(?:auto|auto-start-reverse|[\d.-]+)$/.test(value);
        else {node.removeAttribute(name);continue;}
        if(!valid)throw new Error('SVG의 속성 값을 확인하세요: '+name);
      }
      if(node.localName==='style') {
        const text=node.textContent.replace(/\/\*[\s\S]*?\*\//g,''),rules=[];let end=0;
        for(const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
          if(text.slice(end,m.index).trim())throw new Error('SVG 스타일 형식이 올바르지 않습니다.');
          const selector=m[1].trim();
          if(!/^\.[a-z_][\w-]*(?:\s*,\s*\.[a-z_][\w-]*)*$/i.test(selector))throw new Error('SVG는 그림 내부의 클래스 스타일만 지원합니다.');
          rules.push(selector+'{'+declarations(m[2])+'}');end=m.index+m[0].length;
        }
        if(text.slice(end).trim())throw new Error('SVG 스타일 형식이 올바르지 않습니다.');
        node.textContent=rules.join('\n');
      }
    }
    const ids=new Set(nodes.map(n=>n.getAttribute('id')).filter(Boolean));
    for(const node of nodes)for(const match of (node.localName==='style'?node.textContent:[...node.attributes].map(a=>a.value).join(' ')).matchAll(/url\(#([^)]+)\)/g))if(!ids.has(match[1]))throw new Error('SVG 내부의 연결 대상이 없습니다: '+match[1]);
    const view=(root.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number);
    const width=view.length===4?view[2]:parseFloat(root.getAttribute('width')),height=view.length===4?view[3]:parseFloat(root.getAttribute('height'));
    if(!(width>0 && height>0 && Number.isFinite(width+height)))throw new Error('SVG의 가로·세로 크기를 확인하세요.');
    if(view.length!==4)root.setAttribute('viewBox','0 0 '+width+' '+height);
    root.setAttribute('width',String(width));root.setAttribute('height',String(height));
    return cache(sourceCache,asset.svg,{svg:new XMLSerializer().serializeToString(root),width,height});
  }
  function imageHTML(block) {
    const {asset,alt,path}=block;
    try {
      const safe=sanitize(asset),data='data:image/svg+xml;base64,'+encode(safe.svg);
      return '<figure class="rw-figure" contenteditable="false" data-fb-figure="'+esc(path)+'" data-fb-svg="'+encode(asset.svg)+'" data-fb-alt="'+esc(alt)+'"><img src="'+data+'" alt="'+esc(alt)+'" width="'+safe.width+'" height="'+safe.height+'"><details class="rw-figure-source"><summary>그림 원본 SVG 보기</summary><pre><code>'+esc(asset.svg)+'</code></pre></details></figure>';
    } catch(error) {
      // Preserve invalid source through Word edits so it can still be repaired in Markdown.
      const original=asset.svg || '';
      return '<figure class="rw-figure rw-figure-error" contenteditable="false" data-fb-figure="'+esc(path)+'" data-fb-svg="'+encode(original)+'" data-fb-alt="'+esc(alt)+'"><p>그림을 표시할 수 없습니다: '+esc(error.message)+'</p><small>'+esc(path)+'</small>'+(original?'<details class="rw-figure-source"><summary>그림 원본 SVG 보기</summary><pre><code>'+esc(original)+'</code></pre></details>':'')+'</figure>';
    }
  }
  function readFigure(node) {
    const path=node.dataset.fbFigure,alt=node.dataset.fbAlt||'그림';
    let svg='';try{svg=node.dataset.fbSvg?decode(node.dataset.fbSvg):'';}catch{}
    return {path,alt,svg,markdown:'!['+alt.replace(/\]/g,'\\]')+']('+path+')'};
  }
  async function rasterize(blocks) {
    const assets=new Map();for(const b of blocks)if(b.type==='image')assets.set(b.path,b.asset);
    const media=[];
    for(const [path,asset] of assets) {
      const safe=sanitize(asset);
      let task=rasterCache.get(safe.svg);
      if(!task) {
        task=(async()=>{
          await document.fonts?.ready;
          const scale=Math.min(2,4096/Math.max(safe.width,safe.height));
          const width=Math.max(1,Math.round(safe.width*scale)),height=Math.max(1,Math.round(safe.height*scale));
          const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
          const context=canvas.getContext('2d');if(!context)throw new Error('그림 변환용 캔버스를 사용할 수 없습니다.');
          const url=URL.createObjectURL(new Blob([safe.svg],{type:'image/svg+xml;charset=utf-8'}));
          try {
            const image=new Image();
            await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('그림 변환 시간이 초과되었습니다. SVG 원본을 확인해 주세요.')),15000);image.onload=()=>{clearTimeout(timer);resolve();};image.onerror=()=>{clearTimeout(timer);reject(new Error('생성된 SVG 그림을 열지 못했습니다.'));};image.src=url;});
            context.fillStyle='#fff';context.fillRect(0,0,width,height);context.drawImage(image,0,0,width,height);
            const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
            if(!png)throw new Error('그림을 PNG로 변환하지 못했습니다.');
            return {bytes:new Uint8Array(await png.arrayBuffer()),width,height,svg:safe.svg};
          } finally {URL.revokeObjectURL(url);canvas.width=canvas.height=1;}
        })();cache(rasterCache,safe.svg,task);
      }
      try{media.push({...(await task),path,id:'figure'+(media.length+1),source:asset.svg});}catch(error){rasterCache.delete(safe.svg);throw error;}
    }
    return media;
  }
  function portableMarkdown(blocks,source) {
    if(!blocks.some(b=>b.type==='image'))return source;
    return blocks.map(b=>{
      if(b.type==='image')return '!['+b.alt.replace(/\]/g,'\\]')+'](data:image/svg+xml;base64,'+encode(sanitize(b.asset).svg)+')';
      if(b.type==='heading')return '#'.repeat(b.level)+' '+b.text;
      if(b.type==='list')return '  '.repeat(b.depth)+(b.ordered?b.number+'. ':'- ')+b.text;
      if(b.type==='quote')return '> '+b.text;
      if(b.type==='rule')return '---';
      if(b.type==='table'){const row=r=>'| '+r.map(c=>c.replace(/\|/g,'\\|')).join(' | ')+' |';return [row(b.rows[0]),row(b.rows[0].map(()=>'---')),...b.rows.slice(1).map(row)].join('\n');}
      if(b.type==='code'){const fence='`'.repeat(Math.max(2,...(b.text.match(/`+/g)||[]).map(s=>s.length))+1);return fence+b.language+'\n'+b.text+'\n'+fence;}
      return b.text;
    }).join('\n\n');
  }
  window.FBDocumentImages=Object.freeze({resolve,sanitize,imageHTML,readFigure,rasterize,portableMarkdown});
})();
