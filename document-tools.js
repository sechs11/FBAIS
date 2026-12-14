/* FBAIS document editing and HWPX export. Format reference: https://tech.hancom.com/hwpxformat/ */
(() => {
  'use strict';
  const escape = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeURL = s => { try { const u = new URL(s); return ['https:','http:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } };
  function runs(source, flags = {}) {
    const out = [], text = String(source), pattern = /\\([\\`*_[\]{}()#+.!|>~-])|!\[([^\]]*)\]\(([^\s)]+)\)|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([\s\S]+?)\*\*|__([\s\S]+?)__|`([^`]+)`|\*([^*\n]+)\*|(?<!\w)_([^_\n]+)_(?!\w)/g;
    let end = 0;
    for (const m of text.matchAll(pattern)) {
      if (m.index > end) out.push({text:text.slice(end,m.index),...flags});
      if (m[1]) out.push({text:m[1],...flags});
      else if (m[2] !== undefined) out.push({text:(m[2] ? m[2]+' ' : '')+'('+m[3]+')',...flags,image:true});
      else if (m[4]) out.push(...runs(m[4],{...flags,url:m[5]}));
      else if (m[6] || m[7]) out.push(...runs(m[6] || m[7],{...flags,bold:true}));
      else if (m[8]) out.push({text:m[8],...flags,code:true});
      else out.push(...runs(m[9] || m[10],{...flags,italic:true}));
      end=m.index+m[0].length;
    }
    if (end<text.length || !out.length) out.push({text:text.slice(end),...flags});
    return out;
  }
  const cells = line => line.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(s=>s.trim().replace(/\\\|/g,'|'));
  function parseBlocks(markdown) {
    const lines=String(markdown ?? '').replace(/\r\n?/g,'\n').split('\n'), result=[];
    let fence='', language='', code=[];
    for(let i=0;i<lines.length;i++) {
      const line=lines[i], trim=line.trim(), marker=/^(`{3,}|~{3,})(.*)$/.exec(trim);
      if(fence) {
        if(marker && marker[1][0]===fence[0] && marker[1].length>=fence.length && !marker[2].trim()) {
          result.push({type:'code',text:code.join('\n'),language}); fence='';code=[];
        } else code.push(line);
        continue;
      }
      if(marker){fence=marker[1];language=marker[2].trim();continue;}
      if(/^\s*(?:<\?xml[^?]*\?>\s*)?<svg[\s>]/i.test(line) || /^\s*<\?xml[^?]*\?>\s*$/.test(line) && /^\s*<svg[\s>]/i.test(lines[i+1]||'')) {
        const svg=[line];while(!svg[svg.length-1].includes('</svg>') && i+1<lines.length)svg.push(lines[++i]);
        result.push({type:'code',language:'svg',text:svg.join('\n')});continue;
      }
      if(!trim)continue;
      const heading=/^(#{1,6})\s+(.+)$/.exec(trim), list=/^(\s*)([-+*]|\d+[.)])\s+(.*)$/.exec(line);
      if(trim.includes('|') && lines[i+1]?.includes('|') && cells(lines[i+1]).every(s=>/^:?-{3,}:?$/.test(s))) {
        const rows=[cells(line)];i++;
        while(lines[i+1]?.includes('|') && lines[i+1].trim()) rows.push(cells(lines[++i]));
        const columns=Math.max(...rows.map(r=>r.length));
        result.push({type:'table',rows:rows.map(r=>Array.from({length:columns},(_,c)=>r[c] || ''))});
      } else if(heading)result.push({type:'heading',level:heading[1].length,text:heading[2]});
      else if(list)result.push({type:'list',depth:Math.min(8,Math.floor(list[1].replace(/\t/g,'  ').length/2)),ordered:/^\d/.test(list[2]),number:parseInt(list[2],10)||1,text:list[3]});
      else if(/^>\s?/.test(trim))result.push({type:'quote',text:trim.replace(/^>\s?/,'')});
      else if(/^(?:-{3,}|\*{3,}|_{3,})$/.test(trim))result.push({type:'rule'});
      else result.push({type:'paragraph',text:line});
    }
    if(fence)result.push({type:'code',text:code.join('\n'),language});
    return result;
  }
  const blocks=source=>{
    const parsed=parseBlocks(source),hasSvg=parsed.some(b=>b.type==='code'&&/^\s*(?:<\?xml[^?]*\?>\s*)?<svg[\s>]/i.test(b.text));
    // Older agent replies wrapped actual figure placements in a Markdown example.
    const expanded=hasSvg?parsed.flatMap(b=>b.type==='code'&&/^(?:md|markdown)$/i.test(b.language)&&/!\[[^\]]*\]\([^\s)]+\.svg\)/i.test(b.text)?parseBlocks(b.text):[b]):parsed;
    return FBDocumentImages.resolve(expanded);
  };
  function imagePlacements(source) {
    const current=blocks(source).filter(b=>b.type==='image');
    for(const code of parseBlocks(source).filter(b=>b.type==='code'&&/^(?:md|markdown)$/i.test(b.language)&&/!\[[^\]]*\]\([^\s)]+\.svg\)/i.test(b.text)))current.push(...FBDocumentImages.resolve(parseBlocks(code.text)).filter(b=>b.type==='image'));
    return current;
  }
  function addImages(source,images=[]) {
    let output=String(source??'');
    if(!Array.isArray(images))throw new Error('생성된 그림 목록의 형식을 확인해 주세요.');
    for(const image of images) {
      const path=String(image?.path||'').replace(/\\/g,'/').replace(/^(?:\.\/)+/,'');
      if(!/^(?!\/|.*(?:^|\/)\.\.(?:\/|$))[^\s`"'<>?#:()[\]]+\.svg$/i.test(path) || typeof image.svg!=='string' || !/^\s*(?:<\?xml[^?]*\?>\s*)?<svg[\s>]/i.test(image.svg))throw new Error('생성된 그림의 파일명 또는 SVG 원본을 확인해 주세요.');
      const current=imagePlacements(output),existing=current.find(b=>b.path===path&&b.asset.svg);
      if(existing){if(existing.asset.svg!==image.svg.trim())throw new Error('서로 다른 그림이 같은 파일명을 사용하고 있습니다: '+path);continue;}
      const alt=String(image.alt||'생성된 그림').replace(/[\[\]\r\n]/g,' ');
      if(!current.some(b=>b.path===path))output+='\n\n!['+alt+']('+path+')';
      const fence='`'.repeat(Math.max(2,...(image.svg.match(/`+/g)||[]).map(s=>s.length))+1);
      output+='\n\n## 별첨: `'+path+'`\n\n'+fence+'svg\n'+image.svg.trim()+'\n'+fence;
    }
    return output;
  }
  function attachImages(source,contexts=[]) {
    let output=String(source??'');
    if(!output.includes('!['))return output;
    const missing=imagePlacements(output).filter(b=>!b.asset.svg&&!/^(?:[a-z]+:|\/\/)/i.test(b.path));
    if(!missing.length)return output;
    const inherited=contexts.map(text=>blocks(String(text??'')).filter(b=>b.type==='image'&&b.asset.svg&&!b.asset.error));
    for(const image of missing) {
      let found;
      for(const candidates of inherited) {
        const exact=candidates.filter(b=>b.path===image.path),matches=exact.length?exact:candidates.filter(b=>b.path.split('/').pop()===image.path.split('/').pop());
        if(matches.length && new Set(matches.map(b=>b.asset.svg)).size===1){found=matches[0];break;}
        if(matches.length)break;
      }
      if(found)output=addImages(output,[{path:image.path,svg:found.asset.svg,alt:image.alt}]);
    }
    return output;
  }
  function inlineHTML(text) {
    return runs(text).map(r=>{
      let s=escape(r.text).replace(/\n/g,'<br>');
      if(r.code)s='<code>'+s+'</code>';
      if(r.bold)s='<strong>'+s+'</strong>';
      if(r.italic)s='<em>'+s+'</em>';
      if(r.url && safeURL(r.url))s='<a href="'+escape(safeURL(r.url))+'" target="_blank" rel="noopener noreferrer">'+s+'</a>';
      return s;
    }).join('');
  }
  function html(markdown) {
    return blocks(markdown).map(b=>{
      if(b.type==='image')return FBDocumentImages.imageHTML(b);
      if(b.type==='table') {
        // Markdown table line breaks must look the same in the editor and exported documents.
        const cellHTML=c=>inlineHTML(c.replace(/<br\s*\/?>/gi,'\n'));
        return '<table><thead><tr>'+b.rows[0].map(c=>'<th>'+cellHTML(c)+'</th>').join('')+'</tr></thead><tbody>'+b.rows.slice(1).map(row=>'<tr>'+row.map(c=>'<td>'+cellHTML(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
      }
      if(b.type==='code')return '<pre data-language="'+escape(b.language)+'"><code>'+escape(b.text)+'</code></pre>';
      if(b.type==='rule')return '<hr>';
      if(b.type==='list'){const tag=b.ordered?'ol':'ul';return '<'+tag+' data-depth="'+b.depth+'" '+(b.ordered?'start="'+b.number+'" ':'')+'style="margin-left:'+b.depth*20+'px"><li>'+inlineHTML(b.text)+'</li></'+tag+'>';}
      const tag=b.type==='heading'?'h'+b.level:b.type==='quote'?'blockquote':'p';
      return '<'+tag+'>'+inlineHTML(b.text)+'</'+tag+'>';
    }).join('') || '<p><br></p>';
  }
  function markdown(element) {
    const quoteText=s=>s.replace(/\\/g,'\\\\').replace(/([`*_[\]])/g,'\\$1').replace(/\u00a0/g,' ');
    const inlineNode=n=>{
      if(n.nodeType===3)return quoteText(n.nodeValue || '');
      if(n.nodeType!==1)return '';
      const t=n.tagName.toLowerCase(), text=inside(n);
      if(t==='br')return '\n';
      if(t==='strong'||t==='b')return text?'**'+text+'**':'';
      if(t==='em'||t==='i')return text?'*'+text+'*':'';
      if(t==='code')return n.textContent.includes('`')?quoteText(n.textContent):'`'+n.textContent+'`';
      if(t==='a' && safeURL(n.getAttribute('href')))return '['+text+']('+safeURL(n.getAttribute('href'))+')';
      return text+(['p','div'].includes(t)?'\n':'');
    };
    const inside=node=>Array.from(node.childNodes || [],inlineNode).join('');
    const figures=new Map();
    const blockTags=/^(P|DIV|H[1-6]|UL|OL|TABLE|PRE|BLOCKQUOTE|HR|FIGURE)$/;
    const children=(parent,depth=0)=>{
      let result='';
      for(const node of parent.childNodes){
        if(node.nodeType===1 && blockTags.test(node.tagName) && result && !result.endsWith('\n'))result+='\n\n';
        result+=walk(node,depth);
      }
      return result;
    };
    const walk=(node,depth=0)=>{
      if(node.nodeType===3)return quoteText(node.nodeValue || '');
      if(node.nodeType!==1)return '';
      const tag=node.tagName.toLowerCase();
      if(tag==='figure' && node.dataset.fbFigure) {
        const figure=FBDocumentImages.readFigure(node);
        if(figure.svg)figures.set(figure.path,figure.svg);
        return figure.markdown+'\n\n';
      }
      if(tag==='pre') {
        const text=node.textContent, longest=Math.max(2,...(text.match(/`+/g)||[]).map(s=>s.length));
        const fence='`'.repeat(longest+1);
        return fence+(node.dataset.language||'')+'\n'+text+'\n'+fence+'\n\n';
      }
      if(tag==='table') {
        const rows=Array.from(node.rows,r=>Array.from(r.cells,c=>inside(c).trim().replace(/\|/g,'\\|').replace(/\n/g,'<br>')));
        if(!rows.length)return '';
        const width=Math.max(...rows.map(r=>r.length));
        const row=r=>'| '+Array.from({length:width},(_,i)=>r[i]||'').join(' | ')+' |';
        return row(rows[0])+'\n'+row(Array(width).fill('---'))+'\n'+rows.slice(1).map(row).join('\n')+'\n\n';
      }
      if(tag==='ul'||tag==='ol') {
        const indent=Number(node.dataset.depth)||depth, start=Number(node.getAttribute('start'))||1;
        return Array.from(node.children).filter(n=>n.tagName==='LI').map((li,i)=>{
          const nested=Array.from(li.children).filter(n=>['UL','OL'].includes(n.tagName));
          const copy=li.cloneNode(true);Array.from(copy.children).filter(n=>['UL','OL'].includes(n.tagName)).forEach(n=>n.remove());
          return '  '.repeat(indent)+(tag==='ol'?(start+i)+'. ':'- ')+inside(copy).trim()+'\n'+nested.map(n=>walk(n,indent+1)).join('');
        }).join('')+'\n';
      }
      if(tag==='hr')return '---\n\n';
      if(/^h[1-6]$/.test(tag))return '#'.repeat(Number(tag[1]))+' '+inside(node).trim()+'\n\n';
      if(tag==='blockquote')return inside(node).trim().split('\n').map(s=>'> '+s).join('\n')+'\n\n';
      if(tag==='p'||tag==='div') {
        const hasBlocks=Array.from(node.children).some(n=>blockTags.test(n.tagName));
        return hasBlocks?children(node,depth):inside(node).replace(/^([#>])/gm,'\\$1')+'\n\n';
      }
      return inlineNode(node);
    };
    const content=children(element).trim();
    return content+[...figures].map(([path,svg])=>'\n\n## 별첨: `'+path+'`\n\n```svg\n'+svg+'\n```').join('');
  }
  function hwpx(title, source, zip, xml, media=[]) {
    const profile=window.FBAISHwpxProfile;
    if(!profile)throw new Error('한글 문서 기본 서식을 불러오지 못했습니다. 화면을 새로고침하세요.');
    // Reject non-XML characters rather than silently deleting part of the manuscript.
    for(const char of String(title)+String(source)) {
      const n=char.codePointAt(0);
      if(!(n===9||n===10||n===13||(n>=32&&n<=0xd7ff)||(n>=0xe000&&n<=0xfffd)||(n>=0x10000&&n<=0x10ffff)))throw new Error('문서에 한글 파일로 저장할 수 없는 제어 문자가 있습니다. 해당 문자를 지운 후 다시 시도하세요.');
    }
    let id=1, first=true;
    const expected=[], expectedParagraphs=[], body=[], notices=[];
    const hpRun=(r,role)=>{
      const key=r.code?'code':profile.chars[role]?role:'body', style=profile.chars[key][Number(!!r.bold)+2*Number(!!r.italic)];
      const text=r.text;
      expected.push(text);
      return '<hp:run charPrIDRef="'+style+'"><hp:t>'+xml(text).replace(/\n/g,'<hp:lineBreak/>')+'</hp:t></hp:run>';
    };
    function para(text, role='body', raw=false, extra='') {
      const content=raw?[{text}]:runs(String(text).replace(/<br\s*\/?>/gi,'\n'));
      // Keep destination URLs readable even when the receiving Hangul viewer disables links.
      const expanded=[];
      for(let n=0;n<content.length;n++){const r=content[n];expanded.push(r);if(r.image)notices.push('이미지는 대체 텍스트와 원본 경로로 포함했습니다.');if(r.url && r.text!==r.url && content[n+1]?.url!==r.url)expanded.push({text:' ('+r.url+')'});}
      expectedParagraphs.push(expanded.map(r=>r.text).join(''));
      const prefix=first?profile.sectionControl:'';first=false;
      return '<hp:p id="'+id+++'" paraPrIDRef="'+profile.paras[role]+'" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0">'+prefix+expanded.map(r=>hpRun(r,role.startsWith('list')?'body':role)).join('')+extra+'</hp:p>';
    }
    function table(rows) {
      const cols=rows[0].length, total=profile.pageWidth, weights=Array.from({length:cols},(_,c)=>Math.min(30,Math.max(6,...rows.map(r=>runs(r[c]).map(t=>t.text).join('').length))));
      const sum=weights.reduce((a,b)=>a+b,0), widths=weights.map(w=>Math.floor(total*w/sum));widths[cols-1]+=total-widths.reduce((a,b)=>a+b,0);
      if(cols>8)notices.push('넓은 표는 한글에서 쪽 배치를 확인해 주세요.');
      const control=first?profile.sectionControl:'';first=false;
      const content=rows.map((row,r)=>'<hp:tr>'+row.map((cell,c)=>'<hp:tc name="" header="'+Number(r===0)+'" hasMargin="1" protect="0" editable="0" dirty="0" borderFillIDRef="'+(r===0?profile.headerBorder:profile.tableBorder)+'"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="TOP" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">'+para(cell,r===0?'cellHeader':'cell')+'</hp:subList><hp:cellAddr colAddr="'+c+'" rowAddr="'+r+'"/><hp:cellSpan colSpan="1" rowSpan="1"/><hp:cellSz width="'+widths[c]+'" height="1000"/><hp:cellMargin left="350" right="350" top="180" bottom="180"/></hp:tc>').join('')+'</hp:tr>').join('');
      return '<hp:p id="'+id+++'" paraPrIDRef="'+profile.paras.body+'" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0">'+control+'<hp:run charPrIDRef="'+profile.chars.body[0]+'"><hp:tbl id="'+id+++'" zOrder="0" numberingType="TABLE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" pageBreak="CELL" repeatHeader="1" rowCnt="'+rows.length+'" colCnt="'+cols+'" cellSpacing="0" borderFillIDRef="'+profile.tableBorder+'" noAdjust="0"><hp:sz width="'+total+'" widthRelTo="ABSOLUTE" height="'+rows.length*1000+'" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="0" right="0" top="350" bottom="350"/><hp:inMargin left="350" right="350" top="180" bottom="180"/>'+content+'</hp:tbl><hp:t/></hp:run></hp:p>';
    }
    const content=blocks(source),embedded=[];
    if(title && !(content[0]?.type==='heading' && content[0].level===1))body.push(para(title,'title',true));
    for(const b of content) {
      if(b.type==='image') {
        const image=media.find(m=>m.path===b.path && m.source===b.asset.svg);
        if(!image)throw new Error('그림 변환을 완료하지 못했습니다: '+b.path);
        const scale=Math.min(profile.pageWidth/image.width,65000/image.height,75);
        const width=Math.round(image.width*scale),height=Math.round(image.height*scale),imageId=id++;
        const replacements={FBAIS_PICTURE_ID:imageId,FBAIS_IMAGE_REF:image.id,FBAIS_IMAGE_WIDTH:width,FBAIS_IMAGE_HEIGHT:height,FBAIS_IMAGE_CENTER_X:Math.round(width/2),FBAIS_IMAGE_CENTER_Y:Math.round(height/2),FBAIS_IMAGE_DESCRIPTION:xml(b.alt)};
        const picture=profile.picture.replace(/FBAIS_[A-Z_]+/g,key=>replacements[key]);
        body.push(para('','figure',false,'<hp:run charPrIDRef="'+profile.chars.body[0]+'">'+picture+'</hp:run>'));
        embedded.push(image.id);
      } else if(b.type==='table')body.push(table(b.rows));
      else if(b.type==='code')body.push(...b.text.split('\n').map(line=>para(line,'code',true)));
      else if(b.type==='rule')body.push(para('────────────────','body',true));
      else if(b.type==='heading')body.push(para(b.text,b.level===1?'title':'heading'+Math.min(3,b.level-1)));
      else if(b.type==='list')body.push(para((b.ordered?b.number+'. ':'• ')+b.text,'list'+b.depth));
      else body.push(para(b.text,b.type==='quote'?'quote':'body'));
    }
    if(!body.length)body.push(para(''));
    const files={mimetype:'application/hwp+zip',...profile.files};
    const stamp=new Date().toISOString().replace(/\.\d{3}Z$/,'Z');
    files['Contents/content.hpf']=files['Contents/content.hpf'].replace('<opf:title />','<opf:title>'+xml(title)+'</opf:title>').replace(/FBAIS_DOCUMENT_DATE/g,stamp);
    files['Contents/section0.xml']=profile.sectionStart+body.join('')+'</hs:sec>';
    files['Preview/PrvText.txt']=expectedParagraphs.join('\n');
    if(media.length) {
      const manifest=media.map(m=>'<opf:item id="'+m.id+'" href="BinData/'+m.id+'.png" media-type="image/png" isEmbeded="1"/>').join('');
      files['Contents/content.hpf']=files['Contents/content.hpf'].replace('</opf:manifest>',manifest+'</opf:manifest>');
      for(const image of media)files['BinData/'+image.id+'.png']=image.bytes;
    }
    const report=validateHwpx(files,expected,embedded,expectedParagraphs);
    const output=zip(files,'application/hwp+zip');
    Object.defineProperty(output,'quality',{value:Object.freeze({...report,notices:[...new Set(notices)],hancomReviewed:false})});
    return output;
  }
  function validateHwpx(files, expected, embedded=[], expectedParagraphs=[]) {
    const required=['mimetype','version.xml','Contents/header.xml','Contents/section0.xml','Contents/content.hpf','META-INF/container.xml'];
    if(required.some(p=>!Object.hasOwn(files,p)) || Object.keys(files)[0]!=='mimetype' || files.mimetype!=='application/hwp+zip')throw new Error('한글 문서 구성 파일 검사에 실패했습니다.');
    const section=files['Contents/section0.xml'];
    if(/linesegarray/.test(section))throw new Error('이전 줄 배치 정보가 남아 있습니다.');
    if(typeof DOMParser==='function') {
      const docs={};
      for(const [name,value] of Object.entries(files))if(/\.(xml|hpf|rdf)$/.test(name)) {
        const doc=new DOMParser().parseFromString(value,'application/xml');
        if(doc.getElementsByTagName('parsererror').length)throw new Error('한글 문서 XML 검사에 실패했습니다: '+name);
        docs[name]=doc;
      }
      const head=docs['Contents/header.xml'], sec=docs['Contents/section0.xml'];
      const ids=tag=>new Set(Array.from(head.getElementsByTagNameNS('*',tag),n=>n.getAttribute('id')));
      const chars=ids('charPr'),paras=ids('paraPr'),borders=ids('borderFill'),styles=ids('style');
      for(const n of sec.getElementsByTagName('*'))for(const [attr,valid] of [['charPrIDRef',chars],['paraPrIDRef',paras],['borderFillIDRef',borders],['styleIDRef',styles]])if(n.hasAttribute(attr)&&!valid.has(n.getAttribute(attr)))throw new Error('한글 문서의 서식 연결 검사에 실패했습니다.');
      for(const item of docs['Contents/content.hpf'].getElementsByTagNameNS('*','item'))if(!Object.hasOwn(files,item.getAttribute('href')))throw new Error('한글 문서 구성 파일 연결이 누락되었습니다.');
      const actual=Array.from(sec.getElementsByTagNameNS('*','t')).filter(n=>n.childNodes.length).map(n=>Array.from(n.childNodes,c=>c.nodeType===3?c.nodeValue:c.localName==='lineBreak'?'\n':c.textContent).join(''));
      const wanted=expected.filter(Boolean);
      if(JSON.stringify(actual)!==JSON.stringify(wanted))throw new Error('변환 전후의 본문 또는 표 셀 내용이 일치하지 않습니다.');
      // Compare paragraph boundaries as well as runs, including intentionally blank code lines.
      const paragraphTexts=Array.from(sec.getElementsByTagNameNS('*','p')).filter(p=>
        !Array.from(p.children).some(r=>Array.from(r.children).some(n=>n.localName==='tbl'))
      ).map(p=>Array.from(p.children).filter(n=>n.localName==='run').flatMap(r=>Array.from(r.children).filter(n=>n.localName==='t')).map(t=>
        Array.from(t.childNodes,c=>c.nodeType===3?c.nodeValue:c.localName==='lineBreak'?'\n':c.textContent).join('')
      ).join(''));
      if(JSON.stringify(paragraphTexts)!==JSON.stringify(expectedParagraphs))throw new Error('변환 전후의 문단 순서 또는 줄바꿈이 일치하지 않습니다.');
      for(const table of sec.getElementsByTagNameNS('*','tbl')) {
        const rows=Array.from(table.children).filter(n=>n.localName==='tr');
        if(rows.length!==Number(table.getAttribute('rowCnt')) || rows.some(r=>r.getElementsByTagNameNS('*','tc').length!==Number(table.getAttribute('colCnt'))))throw new Error('한글 표의 행·열 검사에 실패했습니다.');
        for(const cell of table.getElementsByTagNameNS('*','cellSz'))if(Number(cell.getAttribute('height'))>1000)throw new Error('표 셀의 초기 높이가 너무 큽니다.');
      }
      const actualImages=Array.from(sec.getElementsByTagNameNS('*','img'),n=>n.getAttribute('binaryItemIDRef'));
      if(JSON.stringify(actualImages)!==JSON.stringify(embedded))throw new Error('변환 전후의 그림 수 또는 연결이 일치하지 않습니다.');
      for(const ref of embedded) {
        const image=files['BinData/'+ref+'.png'];
        if(!(image instanceof Uint8Array) || image.length<24 || [137,80,78,71,13,10,26,10].some((byte,i)=>image[i]!==byte))throw new Error('한글 문서에 삽입할 그림 데이터가 손상되었습니다.');
      }
    }
    return {structure:true,content:typeof DOMParser==='function',layoutCacheRemoved:true,images:embedded.length};
  }
  window.FBDocument=Object.freeze({html,markdown,blocks,runs,hwpx,safeURL,addImages,attachImages});
})();
