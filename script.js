/* PDF Toolkit V43 — universal PDF password dialog; Enter-to-process keyboard support. */
(() => {
'use strict';
const { PDFDocument, StandardFonts, rgb, degrees } = PDFLib;
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const $ = id => document.getElementById(id);
const tools = [
 {id:'merge',cat:'organise',name:'Merge PDF',desc:'Combine multiple PDFs into one document.',icon:'▣',multi:true,types:'.pdf',run:merge},
 {id:'split',cat:'organise',name:'Split PDF',desc:'Download every page as a separate PDF in a ZIP.',icon:'⇱',types:'.pdf',run:split},
 {id:'extract',cat:'organise',name:'Extract pages',desc:'Save selected pages into a new PDF.',icon:'▤',types:'.pdf',run:extract},
 {id:'delete',cat:'organise',name:'Delete pages',desc:'Remove selected pages from your PDF.',icon:'⌫',types:'.pdf',run:deletePages},
 {id:'reorder',cat:'organise',name:'Reorder pages',desc:'Rearrange pages using a page-number sequence.',icon:'↕',types:'.pdf',run:reorder},
 {id:'rotate',cat:'organise',name:'Rotate pages',desc:'Rotate selected pages by 90, 180 or 270 degrees.',icon:'⟳',types:'.pdf',run:rotate},
 {id:'duplicate',cat:'organise',name:'Duplicate pages',desc:'Duplicate selected pages in the document.',icon:'▧',types:'.pdf',run:duplicate},
 {id:'compress',cat:'organise',name:'Compress PDF',desc:'Reduce size by rasterising pages; quality may reduce.',icon:'⇣',types:'.pdf',run:compress},
 {id:'jpg',cat:'convert',name:'PDF to JPG',desc:'Render PDF pages as JPG images in a ZIP.',icon:'▧',types:'.pdf',run:pdfToImage},
 {id:'png',cat:'convert',name:'PDF to PNG',desc:'Render PDF pages as PNG images in a ZIP.',icon:'▧',types:'.pdf',run:pdfToImage},
 {id:'text',cat:'convert',name:'PDF to text',desc:'Extract selectable text into a TXT file.',icon:'T',types:'.pdf',run:pdfToText},
 {id:'docx',cat:'convert',name:'PDF to Word',desc:'Choose a visually faithful page-image Word file or a reconstructed editable Word document.',icon:'W',types:'.pdf',run:pdfToDocx},
 {id:'xlsx',cat:'convert',name:'PDF to Excel',desc:'Export extracted text lines to a worksheet; tables may need cleanup.',icon:'X',types:'.pdf',run:pdfToXlsx},
 {id:'pptx',cat:'convert',name:'PDF to PowerPoint',desc:'Convert each PDF page into a full-slide PowerPoint image. Slide appearance is preserved; page content is not individually editable.',icon:'P',types:'.pdf',run:pdfToPowerPoint},
 {id:'powerpointpdf',cat:'convert',name:'PowerPoint to PDF',desc:'Convert PPTX slides into a PDF. Text, images and basic shapes are reconstructed; complex effects may be simplified.',icon:'P',types:'.pptx',run:powerPointToPdf},
 {id:'imagepdf',cat:'convert',name:'JPG to PDF',desc:'Convert JPG images into a PDF document.',icon:'▧',types:'.jpg,.jpeg,.png',multi:true,run:imageToPdf},
 {id:'pngpdf',cat:'convert',name:'PNG to PDF',desc:'Convert one or more PNG images into a PDF document.',icon:'▧',types:'.png',multi:true,run:imageToPdf},
 {id:'wordpdf',cat:'convert',name:'Word to PDF',desc:'Convert DOCX pages with diagrams, images, tables, colours and layout preserved as page images.',icon:'W',types:'.docx',run:wordToPdf},
 {id:'excelpdf',cat:'convert',name:'Excel to PDF',desc:'Convert XLS and XLSX worksheets into a readable PDF.',icon:'X',types:'.xlsx,.xls',run:excelToPdf},
 {id:'rotatepdf',cat:'edit',name:'Rotate PDF',desc:'Rotate selected pages by 90, 180 or 270 degrees.',icon:'⟳',types:'.pdf',run:rotate},
 {id:'crop',cat:'edit',name:'Crop PDF',desc:'Crop only the preview page or apply the selected crop area to the entire PDF.',icon:'⌗',types:'.pdf',run:cropPdf},
 {id:'addtext',cat:'edit',name:'Add text',desc:'Place text on a selected page and position.',icon:'T',types:'.pdf',run:addText},
 {id:'pagenum',cat:'edit',name:'Page numbers',desc:'Add page numbers to all pages.',icon:'#',types:'.pdf',run:pageNumbers},
 {id:'watermark',cat:'edit',name:'Watermark',desc:'Add a diagonal text watermark.',icon:'◈',types:'.pdf',run:watermark},
 {id:'header',cat:'edit',name:'Header & footer',desc:'Add a simple header and footer to each page.',icon:'≡',types:'.pdf',run:headerFooter},
 {id:'insertimage',cat:'edit',name:'Insert image',desc:'Place an image on a chosen page.',icon:'▧',types:'.pdf,.jpg,.jpeg,.png',multi:true,run:insertImage},
 {id:'annotate',cat:'edit',name:'Basic annotation',desc:'Add a text note to a selected page.',icon:'✎',types:'.pdf',run:addText},
 {id:'protect',cat:'protect',name:'Password protection',desc:'Encrypt a PDF with a password using AES-256 and optionally restrict printing, copying and editing.',icon:'♢',types:'.pdf',run:protectPdf},
 {id:'unlock',cat:'protect',name:'Unlock PDF',desc:'Open an authorised password-protected PDF and create a printable copy.',icon:'♧',types:'.pdf',run:unlockPdf}
];
let active=null, files=[], objectUrls=[];
// V42 visual crop editor state
let cropPreviewToken=0;
let cropSelection={x:5,y:5,w:90,h:90};
const formatSize = n => n < 1024*1024 ? (n/1024).toFixed(1)+' KB' : (n/1024/1024).toFixed(2)+' MB';
const safeName = s => s.replace(/\.[^.]+$/,'').replace(/[^\w.-]+/g,'_');
function showMessage(msg,type='info'){ $('message').textContent=msg; $('message').className='message '+type; }
function setProgress(p,label){$('progressWrap').classList.remove('hidden');$('progressBar').style.width=p+'%';$('progressPct').textContent=Math.round(p)+'%';$('progressText').textContent=label||'Processing…';}
function clearProgress(){$('progressWrap').classList.add('hidden');$('progressBar').style.width='0%';}
function toolIconSvg(id){
 const common='fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
 const icons={
  merge:`<svg viewBox="0 0 48 48" ${common}><rect x="5" y="5" width="17" height="22" rx="3"/><rect x="26" y="21" width="17" height="22" rx="3"/><path d="M12 12l8 8m-8 0l8-8M28 28l8 8m-8 0l8-8"/></svg>`,
  split:`<svg viewBox="0 0 48 48" ${common}><rect x="15" y="13" width="19" height="23" rx="3"/><path d="M19 18L8 7m0 0v8m0-8h8M29 30l11 11m0 0v-8m0 8h-8"/></svg>`,
  extract:`<svg viewBox="0 0 48 48" ${common}><path d="M13 5h16l8 8v25H13z"/><path d="M29 5v9h8M18 21h14M18 27h8"/><path d="M24 34v-8m0 0l-4 4m4-4l4 4"/></svg>`,
  delete:`<svg viewBox="0 0 48 48" ${common}><path d="M12 14h24M19 14V9h10v5m-14 0l2 26h14l2-26"/><path d="M20 21l8 8m0-8l-8 8"/></svg>`,
  reorder:`<svg viewBox="0 0 48 48" ${common}><path d="M12 14h22M12 24h22M12 34h22"/><path d="M37 18l-5-5-5 5M27 30l5 5 5-5"/></svg>`,
  rotate:`<svg viewBox="0 0 48 48" ${common}><path d="M37 19a15 15 0 0 0-26-7L7 16"/><path d="M7 8v8h8M11 29a15 15 0 0 0 26 7l4-4"/><path d="M41 40v-8h-8"/></svg>`,
  duplicate:`<svg viewBox="0 0 48 48" ${common}><rect x="17" y="7" width="24" height="29" rx="3"/><path d="M11 15H8v27h24v-3M23 15h12M23 21h12"/></svg>`,
  compress:`<svg viewBox="0 0 48 48" ${common}><path d="M7 7l13 13m-13 0V7h13M41 7L28 20m13 0V7H28M7 41l13-13M7 28v13h13M41 41L28 28m13 0v13H28"/></svg>`,
  jpg:`<svg viewBox="0 0 48 48" ${common}><rect x="6" y="7" width="36" height="34" rx="4"/><circle cx="17" cy="17" r="3"/><path d="M9 35l10-10 7 7 5-5 8 8"/></svg>`,
  png:`<svg viewBox="0 0 48 48" ${common}><rect x="6" y="7" width="36" height="34" rx="4"/><circle cx="17" cy="17" r="3"/><path d="M9 35l10-10 7 7 5-5 8 8"/></svg>`,
  text:`<svg viewBox="0 0 48 48" ${common}><path d="M11 7h20l7 7v27H11zM31 7v8h7"/><path d="M17 22h15M17 28h15M17 34h10"/></svg>`,
  docx:`<svg viewBox="0 0 48 48" ${common}><path d="M10 5h19l9 9v29H10zM29 5v10h9"/><path d="M16 23l5 13 4-10 4 10 4-13"/></svg>`,
  xlsx:`<svg viewBox="0 0 48 48" ${common}><rect x="7" y="7" width="34" height="34" rx="3"/><path d="M7 18h34M7 29h34M18 7v34M29 7v34"/><path d="M11 22l4 4m0-4l-4 4"/></svg>`,
  pptx:`<svg viewBox="0 0 48 48" ${common}><path d="M9 6h22l8 8v28H9zM31 6v9h8"/><path d="M16 21h13a5 5 0 0 1 0 10H16zM16 21v14"/><path d="M16 35h16"/></svg>`,
  powerpointpdf:`<svg viewBox="0 0 48 48" ${common}><path d="M8 6h22l8 8v28H8zM30 6v9h8"/><path d="M14 22h12a5 5 0 0 1 0 10H14zM14 22v13"/><path d="M29 36h12m-5-5 5 5-5 5"/></svg>`,
  imagepdf:`<svg viewBox="0 0 48 48" ${common}><rect x="5" y="7" width="25" height="25" rx="3"/><circle cx="13" cy="15" r="2"/><path d="M7 28l8-8 5 5 4-4 4 5"/><path d="M27 27h14v15H27zM30 32h8M30 36h8"/></svg>`,
  wordpdf:`<svg viewBox="0 0 48 48" ${common}><path d="M7 5h21l8 8v16H7zM28 5v9h8"/><path d="M13 18l3 8 3-6 3 6 3-8"/><path d="M26 35h15m-5-5l5 5-5 5"/></svg>`,
  excelpdf:`<svg viewBox="0 0 48 48" ${common}><rect x="5" y="5" width="25" height="29" rx="3"/><path d="M5 14h25M13 5v29M21 5v29"/><path d="M13 19l7 8m0-8l-7 8M27 36h15m-5-5l5 5-5 5"/></svg>`,
  addtext:`<svg viewBox="0 0 48 48" ${common}><path d="M8 9h32M24 9v30M16 39h16"/><path d="M34 29v12m-6-6h12"/></svg>`,
  pagenum:`<svg viewBox="0 0 48 48" ${common}><path d="M11 5h20l7 7v31H11zM31 5v8h7"/><path d="M17 22h15M17 28h8"/><circle cx="30" cy="35" r="5"/><path d="M29 33v4"/></svg>`,
  watermark:`<svg viewBox="0 0 48 48" ${common}><path d="M8 34L34 8l7 7-26 26H8z"/><path d="M6 15h16M6 21h10M28 39h14"/></svg>`,
  header:`<svg viewBox="0 0 48 48" ${common}><rect x="7" y="6" width="34" height="36" rx="3"/><path d="M7 15h34M7 34h34M13 22h22M13 27h16"/></svg>`,
  crop:`<svg viewBox="0 0 48 48" ${common}><path d="M15 6v27a4 4 0 0 0 4 4h23M6 15h27a4 4 0 0 1 4 4v23"/><path d="M15 6v9H6M37 42v-5h5"/></svg>`,
  insertimage:`<svg viewBox="0 0 48 48" ${common}><rect x="5" y="7" width="35" height="32" rx="3"/><circle cx="15" cy="17" r="3"/><path d="M7 34l10-10 7 7 6-7 8 10"/><path d="M35 5v12m-6-6h12"/></svg>`,
  annotate:`<svg viewBox="0 0 48 48" ${common}><path d="M7 8h34v25H22l-9 8v-8H7z"/><path d="M16 17h16M16 23h11"/><path d="M28 37l10-10 4 4-10 10-5 1z"/></svg>`,
  protect:`<svg viewBox="0 0 48 48" ${common}><path d="M24 5l16 6v11c0 10-7 17-16 21C15 39 8 32 8 22V11z"/><rect x="17" y="21" width="14" height="11" rx="2"/><path d="M20 21v-4a4 4 0 0 1 8 0v4"/></svg>`,
  unlock:`<svg viewBox="0 0 48 48" ${common}><path d="M13 21v-5a9 9 0 0 1 17-4"/><rect x="10" y="21" width="28" height="21" rx="3"/><path d="M24 28v7"/></svg>`
 };
 return icons[id]||`<svg viewBox="0 0 48 48" ${common}><rect x="8" y="8" width="32" height="32" rx="5"/><path d="M16 24h16"/></svg>`;
}
function renderSections(filter='',cat=''){
 const root=$('toolSections');root.innerHTML='';
 const categoryNames={organise:'Organize',convert:'Convert',protect:'Protect',edit:'Edit'};
 const categoryOrder=['organise','convert','protect','edit'];
 const filtered=tools.filter(t=>(!cat||t.cat===cat)&&(`${t.name} ${t.desc}`).toLowerCase().includes(filter.toLowerCase()));
 if(!filtered.length){
  root.innerHTML='<div class="empty-tools"><span>⌕</span><strong>No matching tools found</strong><small>Try another search term or choose All PDF Tools.</small></div>';
  return;
 }
 const groups=cat?[[cat,filtered]]:categoryOrder.map(key=>[key,filtered.filter(t=>t.cat===key)]).filter(([,items])=>items.length);
 const iconColors={merge:'coral',split:'coral',compress:'coral',jpg:'blue',png:'blue',text:'slate',docx:'word',xlsx:'excel',imagepdf:'yellow',pngpdf:'yellow',wordpdf:'word',excelpdf:'excel',pptx:'powerpoint',powerpointpdf:'powerpoint',rotatepdf:'violet',crop:'violet',addtext:'violet',pagenum:'violet',watermark:'violet',header:'violet',insertimage:'violet',annotate:'violet',protect:'green',unlock:'green'};
 groups.forEach(([key,items])=>{
  const section=document.createElement('section');section.className='tool-catalogue';
  section.innerHTML=`<div class="catalogue-title"><h2>${categoryNames[key]}</h2><span class="catalogue-count">${items.length} tools</span></div><div class="tool-grid"></div>`;
  const grid=section.querySelector('.tool-grid');
  items.forEach(t=>{
   const b=document.createElement('button');b.className='tool-card';
   const color=iconColors[t.id]||(t.cat==='organise'?'coral':t.cat==='convert'?'blue':t.cat==='protect'?'green':'violet');
   const iconSvg=toolIconSvg(t.id);
   b.innerHTML=`<span class="tool-icon icon-${color}"><span>${iconSvg}</span></span><strong>${t.name}</strong><small>${t.desc}</small>`;
   b.addEventListener('click',()=>openTool(t.id));grid.appendChild(b);
  });
  root.appendChild(section);
 });
 const total=filtered.length;
 const countLabel=document.getElementById('toolCount');
 if(countLabel)countLabel.textContent=total+' tools available';
}
function openTool(id){$('megaMenu').classList.add('hidden');if(!active)history.pushState({pdfToolkitTool:true},'','#tool-'+id);active=tools.find(t=>t.id===id);files=[];$('dashboardView').classList.add('hidden');$('workspace').classList.remove('hidden');$('toolSections').classList.add('hidden');$('toolbar').classList.add('hidden');$('activeTitle').textContent=active.name;$('activeDescription').textContent=active.desc;$('acceptedTypes').textContent='Accepted files: '+active.types;$('fileInput').accept=active.types;$('fileInput').multiple=!!active.multi;$('fileList').innerHTML='';$('toolOptions').innerHTML='';$('downloadArea').classList.add('hidden');$('message').classList.add('hidden');clearProgress();$('runBtn').disabled=true;$('runBtn').textContent='Process PDF →';$('dropzone').classList.remove('hidden');renderOptions();window.scrollTo({top:0,behavior:'smooth'});}
function closeTool(){if(location.hash.startsWith('#tool-'))history.replaceState({},'',location.pathname+location.search);$('workspace').classList.add('hidden');$('dashboardView').classList.remove('hidden');$('toolSections').classList.remove('hidden');$('toolbar').classList.remove('hidden');active=null;clearFiles();renderSections($('toolSearch').value);}
function addField(label,id,placeholder='',type='text',hint='',value=''){const d=document.createElement('div');d.className='field';d.innerHTML=`<label for="${id}">${label}</label><input id="${id}" type="${type}" placeholder="${placeholder}" value="${value}">${hint?`<small class="hint">${hint}</small>`:''}`;$('toolOptions').appendChild(d);}
function addSelect(label,id,opts,hint=''){const d=document.createElement('div');d.className='field';d.innerHTML=`<label for="${id}">${label}</label><select id="${id}">${opts.map(o=>`<option value="${o[0]}">${o[1]}</option>`).join('')}</select>${hint?`<small class="hint">${hint}</small>`:''}`;$('toolOptions').appendChild(d);}
function renderOptions(){const id=active.id;
 if(['extract','delete','rotate','rotatepdf','duplicate'].includes(id))addField('Page numbers','pages','e.g. 1, 3-5','text','Use comma-separated page numbers and ranges. Pages are 1-based.');
 if(id==='reorder')addField('New page order','order','e.g. 3,1,2','text','Enter every page number exactly once. Example: 3,1,2.');
 if(id==='rotate'||id==='rotatepdf')addSelect('Rotation','angle',[['90','90° clockwise'],['180','180°'],['270','270° clockwise']]);
 if(id==='compress')addSelect('Compression quality','quality',[['low','Low (smaller file, lower quality)'],['medium','Medium'],['high','High (larger file, better quality)']], 'Pages are rasterised. This is lossy and may increase file size for some PDFs.');
 if(['jpg','png','pptx'].includes(id))addSelect('Image quality / scale','scale',[['1','Standard'],['1.5','High'],['2','Very high']]);
 if(id==='docx'){
  addSelect('Word conversion mode','wordMode',[['visual','Preserve Original Layout — exact page appearance, not individually editable'],['editable','Editable Word — reconstructed text, paragraphs and detected tables']],'Choose Visual when appearance is the priority. Choose Editable when you need to edit the extracted text. Editable mode approximates page layout; complex diagrams, charts and scanned pages are retained in the optional reference appendix.');
  addField('Pages to convert (optional)','wordPages','e.g. 1-10 or 1, 3, 5','text','Leave blank to convert all pages. The ICAI test PDF contains 818 pages; start with a small range to check the output.');
  addSelect('Include original PDF pages in editable Word','wordVisuals',[['no','No — keep only reconstructed editable content'],['yes','Yes — add a separate visual reference appendix']],'The appendix is separate from the editable section. It preserves diagrams, charts, scanned pages and original page design as images; those appendix images are not individually editable.');
  addSelect('Snapshot image quality','wordImageQuality',[['1.15','Standard — smaller file'],['1.45','High — recommended'],['1.8','Very high — larger file']],'Applies to the original-page reference appendix and the visual-layout mode.');
 }
 if(id==='addtext'||id==='annotate')renderAddTextControls();
 if(id==='watermark')addField('Watermark text','watermarkText','CONFIDENTIAL','text','','CONFIDENTIAL');
 if(id==='pagenum')addSelect('Position','position',[['bottom-center','Bottom centre'],['bottom-right','Bottom right'],['top-right','Top right']]);
 if(id==='header'){addField('Header text','headerText','Optional header');addField('Footer text','footerText','Optional footer');}
 if(id==='crop')renderCropControls();
 if(id==='insertimage')insertImageControls();
 if(id==='protect'){
  addField('Password to open the PDF','protectPassword','Enter password','password','Required to open the file. If you lose it, the PDF cannot be recovered.');
  addField('Confirm password','protectPassword2','Re-enter password','password');
  addField('Owner password (optional)','protectOwnerPassword','Leave blank to generate a random one','password','Needed to change permissions. Only matters if you restrict printing, copying or editing below.');
  addSelect('Allow printing','protectPrint',[['yes','Yes'],['no','No']]);
  addSelect('Allow copying text and images','protectCopy',[['yes','Yes'],['no','No']]);
  addSelect('Allow editing','protectModify',[['yes','Yes'],['no','No']],'Permission restrictions are honoured by compliant PDF viewers; the open password is what provides real protection.');
 }
 if(id==='unlock')addField('PDF password','pdfPassword','Enter password','password','Only unlock files you are authorised to access. The output is a rasterised copy, not a lossless decryption.');}
function accepted(file){const ext='.'+(file.name.split('.').pop()||'').toLowerCase();return active.types.split(',').includes(ext);}
function onFiles(list){for(const f of list){if(!accepted(f)){showMessage(`${f.name}: unsupported file type. Accepted: ${active.types}`,'error');continue;}if(files.some(x=>x.name===f.name&&x.size===f.size)){continue;}files.push(f);}renderFiles();if(active&&active.id==='insertimage')refreshInsertImagePreview();if(active&&active.id==='crop')refreshCropPreview();if(active&&(active.id==='addtext'||active.id==='annotate'))refreshAddTextPreview();$('runBtn').disabled=files.length===0; if(files.length) $('message').classList.add('hidden');}
function renderFiles(){$('fileList').innerHTML='';files.forEach((f,i)=>{const r=document.createElement('div');r.className='file-row';r.innerHTML=`<span class="file-badge">${f.name.split('.').pop().toUpperCase()}</span><div class="file-meta"><strong title="${f.name}">${f.name}</strong><small>${formatSize(f.size)}</small></div><button class="remove-file" aria-label="Remove ${f.name}">×</button>`;r.querySelector('button').onclick=()=>{files.splice(i,1);renderFiles();if(active&&active.id==='insertimage')refreshInsertImagePreview();if(active&&active.id==='crop')refreshCropPreview();if(active&&(active.id==='addtext'||active.id==='annotate'))refreshAddTextPreview();$('runBtn').disabled=!files.length};$('fileList').appendChild(r)});}
function clearFiles(){cropPreviewToken++;files=[];$('fileList').innerHTML='';$('fileInput').value='';$('runBtn').disabled=true;$('downloadArea').classList.add('hidden');$('message').classList.add('hidden');clearProgress();objectUrls.forEach(URL.revokeObjectURL);objectUrls=[];}
function parsePages(str,total){const set=new Set();str.split(',').map(x=>x.trim()).filter(Boolean).forEach(part=>{if(/^\d+$/.test(part)){set.add(Number(part));return;}const m=part.match(/^(\d+)\s*-\s*(\d+)$/);if(!m)throw Error('Invalid page selection. Use values such as 1, 3-5.');let a=+m[1],b=+m[2];if(a>b)[a,b]=[b,a];for(let n=a;n<=b;n++)set.add(n);});const arr=[...set].sort((a,b)=>a-b);if(!arr.length||arr.some(n=>n<1||n>total))throw Error(`Enter valid page numbers between 1 and ${total}.`);return arr.map(n=>n-1);}

// Shared password handling for every PDF tool that reads PDF.js or pdf-lib data.
const pdfPasswordCache=new WeakMap();
let pdfPasswordDialogPromise=null;
const rasterizedPdfDocs=new WeakSet();

function askForPdfPassword(file,incorrect=false){
 if(pdfPasswordDialogPromise)return pdfPasswordDialogPromise;
 pdfPasswordDialogPromise=new Promise(resolve=>{
  let modal=document.getElementById('globalPdfPasswordModal');
  if(!modal){
   modal=document.createElement('div');
   modal.id='globalPdfPasswordModal';
   modal.className='pdf-password-overlay';
   modal.innerHTML=`
    <section class="pdf-password-dialog" role="dialog" aria-modal="true" aria-labelledby="pdfPasswordTitle">
     <button type="button" class="pdf-password-close" aria-label="Close">×</button>
     <h2 id="pdfPasswordTitle">This file requires password</h2>
     <p class="pdf-password-filename"></p>
     <div class="pdf-password-input-wrap">
      <input type="password" id="globalPdfPasswordInput" autocomplete="current-password" aria-label="PDF password">
      <p class="pdf-password-error" aria-live="polite"></p>
     </div>
     <div class="pdf-password-footer"><button type="button" class="pdf-password-ok">OK</button></div>
    </section>`;
   document.body.appendChild(modal);
  }
  const input=modal.querySelector('#globalPdfPasswordInput');
  const filename=modal.querySelector('.pdf-password-filename');
  const error=modal.querySelector('.pdf-password-error');
  filename.textContent=file.name||'Protected PDF';
  error.textContent=incorrect?'Incorrect password. Please try again.':'';
  input.value='';
  modal.classList.add('is-visible');
  const ok=modal.querySelector('.pdf-password-ok');
  const close=modal.querySelector('.pdf-password-close');
  const finish=value=>{
   modal.classList.remove('is-visible');
   ok.removeEventListener('click',submit);
   close.removeEventListener('click',cancel);
   input.removeEventListener('keydown',onKey);
   pdfPasswordDialogPromise=null;
   resolve(value);
  };
  const submit=()=>{
   if(!input.value){error.textContent='Please enter the document password.';input.focus();return;}
   finish(input.value);
  };
  const cancel=()=>finish(null);
  const onKey=e=>{
   if(e.key==='Enter'){e.preventDefault();submit();}
   else if(e.key==='Escape'){e.preventDefault();cancel();}
  };
  ok.addEventListener('click',submit);
  close.addEventListener('click',cancel);
  input.addEventListener('keydown',onKey);
  setTimeout(()=>input.focus(),30);
 });
 return pdfPasswordDialogPromise;
}
async function getPdfJsDocument(file){
 const data=await file.arrayBuffer();
 const cached=pdfPasswordCache.get(file);
 const task=pdfjsLib.getDocument({data,password:cached||undefined});
 let cancelled=false;
 task.onPassword=(updatePassword,reason)=>{
  askForPdfPassword(file,reason===2).then(password=>{
   if(password===null){cancelled=true;task.destroy();return;}
   pdfPasswordCache.set(file,password);
   updatePassword(password);
  }).catch(()=>task.destroy());
 };
 try{return await task.promise;}
 catch(e){
  if(cancelled)throw Error('Password entry cancelled. No changes were made.');
  throw e;
 }
}
async function rasterizePdfJsDocument(pdf,scale=1.6){
 const out=await PDFDocument.create();
 for(let n=1;n<=pdf.numPages;n++){
  const page=await pdf.getPage(n),viewport=page.getViewport({scale});
  const canvas=document.createElement('canvas');
  canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
  await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92));
  if(!blob)throw Error('Could not render protected PDF page '+n+'.');
  const image=await out.embedJpg(await blob.arrayBuffer());
  const outPage=out.addPage([image.width,image.height]);
  outPage.drawImage(image,{x:0,y:0,width:image.width,height:image.height});
  canvas.width=0;canvas.height=0;
  setProgress(n/pdf.numPages*35,'Opening protected PDF: page '+n+' of '+pdf.numPages);
 }
 rasterizedPdfDocs.add(out);
 return out;
}
async function loadPdf(file){
 try{return await PDFDocument.load(await file.arrayBuffer(),{ignoreEncryption:false});}
 catch(e){
  if(!/encrypt|password|decrypt/i.test(e.message||''))throw e;
  const pdf=await getPdfJsDocument(file);
  return rasterizePdfJsDocument(pdf);
 }
}

async function savePdf(doc,name){const bytes=await doc.save();return downloadBlob(new Blob([bytes],{type:'application/pdf'}),name);}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob);objectUrls.push(url);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>{URL.revokeObjectURL(url);objectUrls=objectUrls.filter(x=>x!==url)},60000);return name;}
async function merge(){if(files.length<2)throw Error('Select at least two PDF files to merge.');const out=await PDFDocument.create();for(let i=0;i<files.length;i++){setProgress((i/files.length)*85,`Adding ${files[i].name}`);const src=await loadPdf(files[i]);const pages=await out.copyPages(src,src.getPageIndices());pages.forEach(p=>out.addPage(p));}await savePdf(out,'merged.pdf');}
async function split(){const src=await loadPdf(files[0]),zip=new JSZip();for(let i=0;i<src.getPageCount();i++){const out=await PDFDocument.create();const [p]=await out.copyPages(src,[i]);out.addPage(p);zip.file(`page-${String(i+1).padStart(3,'0')}.pdf`,await out.save());setProgress((i+1)/src.getPageCount()*90,'Preparing page '+(i+1));}downloadBlob(await zip.generateAsync({type:'blob'}),safeName(files[0].name)+'-pages.zip');}
async function extract(){const src=await loadPdf(files[0]),ids=parsePages($('pages').value,src.getPageCount()),out=await PDFDocument.create();(await out.copyPages(src,ids)).forEach(p=>out.addPage(p));await savePdf(out,'extracted-pages.pdf');}
async function deletePages(){const src=await loadPdf(files[0]),del=new Set(parsePages($('pages').value,src.getPageCount()));if(del.size===src.getPageCount())throw Error('You cannot delete every page.');const ids=src.getPageIndices().filter(i=>!del.has(i)),out=await PDFDocument.create();(await out.copyPages(src,ids)).forEach(p=>out.addPage(p));await savePdf(out,'pages-removed.pdf');}
async function reorder(){const src=await loadPdf(files[0]),raw=$('order').value.split(',').map(x=>Number(x.trim()));if(raw.length!==src.getPageCount()||raw.some(n=>!Number.isInteger(n)||n<1||n>src.getPageCount())||new Set(raw).size!==raw.length)throw Error(`Enter each page from 1 to ${src.getPageCount()} exactly once.`);const out=await PDFDocument.create();(await out.copyPages(src,raw.map(n=>n-1))).forEach(p=>out.addPage(p));await savePdf(out,'reordered.pdf');}
async function rotate(){const src=await loadPdf(files[0]),ids=parsePages($('pages').value,src.getPageCount()),angle=Number($('angle').value);ids.forEach(i=>{const p=src.getPage(i);p.setRotation(degrees((p.getRotation().angle+angle)%360));});await savePdf(src,'rotated.pdf');}
async function duplicate(){const src=await loadPdf(files[0]),ids=parsePages($('pages').value,src.getPageCount()),out=await PDFDocument.create();for(let i=0;i<src.getPageCount();i++){let [p]=await out.copyPages(src,[i]);out.addPage(p);if(ids.includes(i)){p=(await out.copyPages(src,[i]))[0];out.addPage(p);}}await savePdf(out,'duplicated-pages.pdf');}
async function renderPdfPages(file,scale=1){const pdf=await getPdfJsDocument(file),arr=[];for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n),viewport=page.getViewport({scale}),canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;arr.push(canvas);setProgress(n/pdf.numPages*85,`Rendering page ${n} of ${pdf.numPages}`);}return arr;}
async function compress(){const quality=$('quality').value,scale=quality==='low'?0.75:quality==='medium'?1:1.35, q=quality==='low'?0.48:quality==='medium'?0.68:0.84;const canvases=await renderPdfPages(files[0],scale),out=await PDFDocument.create();for(let i=0;i<canvases.length;i++){const c=canvases[i],blob=await new Promise(r=>c.toBlob(r,'image/jpeg',q)),bytes=await blob.arrayBuffer(),img=await out.embedJpg(bytes),p=out.addPage([img.width,img.height]);p.drawImage(img,{x:0,y:0,width:img.width,height:img.height});c.width=0;c.height=0;}const before=files[0].size,after=await out.save();downloadBlob(new Blob([after],{type:'application/pdf'}),'compressed.pdf');const pct=((before-after.byteLength)/before*100).toFixed(1);showMessage(`Original: ${formatSize(before)} · Output: ${formatSize(after.byteLength)} · Size change: ${pct}% ${pct<0?'(file became larger)':'reduction'}. Compression is lossy and text may no longer be selectable.`,'success');}
async function pdfToImage(){const scale=Number($('scale').value),canvases=await renderPdfPages(files[0],scale),zip=new JSZip(),ext=active.id==='jpg'?'jpeg':'png';for(let i=0;i<canvases.length;i++){const blob=await new Promise(r=>canvases[i].toBlob(r,ext==='jpeg'?'image/jpeg':'image/png',0.9));zip.file(`page-${i+1}.${ext==='jpeg'?'jpg':'png'}`,blob);canvases[i].width=0;canvases[i].height=0;}downloadBlob(await zip.generateAsync({type:'blob'}),safeName(files[0].name)+'-'+ext+'.zip');}
async function extractText(file){const pdf=await getPdfJsDocument(file);let text='';for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n),content=await page.getTextContent();text+=`\n\n--- Page ${n} ---\n`+content.items.map(x=>x.str).join(' ');setProgress(n/pdf.numPages*85,`Extracting page ${n}`);}return text;}
async function pdfToText(){const text=await extractText(files[0]);downloadBlob(new Blob([text],{type:'text/plain;charset=utf-8'}),safeName(files[0].name)+'.txt');if(!text.trim())showMessage('No selectable text found. This may be a scanned PDF; OCR is not included in this version.','info');}
function wordXmlEscape(value){return String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');}
function wordRun(text,opts={}){
 const safe=wordXmlEscape(text),bold=opts.bold?'<w:b/>':'',italic=opts.italic?'<w:i/>':'',size=opts.size?`<w:sz w:val="${Math.max(16,Math.min(64,Math.round(opts.size*2)))}"/>`:'';
 const color=opts.color?`<w:color w:val="${opts.color}"/>`:'';
 return `<w:r><w:rPr>${bold}${italic}${size}${color}</w:rPr><w:t xml:space="preserve">${safe}</w:t></w:r>`;
}
function wordParagraph(text,opts={}){
 const align=opts.align?`<w:jc w:val="${opts.align}"/>`:'';
 const before=opts.before||0,after=opts.after??60;
 const indent=Number.isFinite(opts.leftIndent)&&opts.leftIndent>0?`<w:ind w:left="${Math.min(9000,Math.round(opts.leftIndent))}"/>`:'';
 const keep=opts.keepNext?'<w:keepNext/>':'';
 return `<w:p><w:pPr>${align}${indent}${keep}<w:spacing w:before="${before}" w:after="${after}"/></w:pPr>${wordRun(text,opts)}</w:p>`;
}
function groupPdfTextLines(content){
 // Keep PDF.js whitespace-only text items. They carry real word boundaries;
 // dropping them joins words such as 'Chartered Accountancy' into one token.
 const items=(content.items||[]).filter(x=>typeof x.str==='string'&&x.str.length>0).map(x=>({text:x.str,x:Number(x.transform?.[4]||0),y:Number(x.transform?.[5]||0),width:Number(x.width||0),font:Number(x.height||Math.hypot(x.transform?.[0]||0,x.transform?.[1]||0)||10),fontName:String(x.fontName||'')}));
 items.sort((a,b)=>b.y-a.y||a.x-b.x);
 const lines=[];
 for(const item of items){
  let line=lines.find(l=>Math.abs(l.y-item.y)<=Math.max(1.7,Math.min(3.2,item.font*.22)));
  if(!line){line={y:item.y,items:[]};lines.push(line);}
  line.items.push(item);
 }
 lines.sort((a,b)=>b.y-a.y);
 for(const line of lines)line.items.sort((a,b)=>a.x-b.x);
 return lines;
}
function lineText(line){
 let out='',prevEnd=null,explicitSpace=false;
 for(const it of line.items){
  const value=String(it.text??'');
  if(!value)continue;
  if(/^\s+$/.test(value)){
   if(out&&!out.endsWith(' '))out+=' ';
   explicitSpace=true;
   prevEnd=it.x+(it.width||value.length*it.font*.25);
   continue;
  }
  const startsWithSpace=/^\s/.test(value);
  if(out&&!out.endsWith(' ')&&!explicitSpace&&!startsWithSpace&&prevEnd!==null){
   const gap=it.x-prevEnd;
   if(gap>Math.max(0.9,it.font*.10))out+=' ';
  }
  out+=value;
  explicitSpace=/\s$/.test(value);
  prevEnd=it.x+(it.width||value.length*it.font*.42);
 }
 return out.replace(/[ \t]+/g,' ').trim();
}
function inferTableColumns(lines,pageWidth){
 const counts=new Map();
 for(const line of lines){
  const seen=new Set();
  for(const it of line.items){if(!it.text.trim())continue;const key=Math.round(it.x/4)*4;seen.add(key);}
  for(const key of seen)counts.set(key,(counts.get(key)||0)+1);
 }
 const minCount=Math.max(4,Math.ceil(lines.length*.04));
 const raw=[...counts].filter(([x,n])=>n>=minCount&&x>12&&x<pageWidth-12).map(([x])=>x).sort((a,b)=>a-b);
 const anchors=[];
 for(const x of raw){if(!anchors.length||x-anchors[anchors.length-1]>24)anchors.push(x);}
 if(anchors.length<3||anchors.length>8)return null;
 let covered=0;
 for(const line of lines){const used=new Set();for(const it of line.items){let best=0,dist=Infinity;anchors.forEach((a,i)=>{const d=Math.abs(it.x-a);if(d<dist){dist=d;best=i;}});if(dist<55)used.add(best);}if(used.size>=2)covered++;}
 if(covered/Math.max(1,lines.length)<.32)return null;
 return anchors;
}
function lineToTableCells(line,anchors){
 const cells=anchors.map(()=>[]);
 for(const it of line.items){if(!it.text.trim())continue;let best=0,dist=Infinity;anchors.forEach((a,i)=>{const d=Math.abs(it.x-a);if(d<dist){dist=d;best=i;}});if(dist<85)cells[best].push(it.text);else cells[best===0?0:best].push(it.text);}
 return cells.map(c=>c.join(' ').replace(/\s+/g,' ').trim());
}
function wordTable(rows,pageWidth){
 if(!rows.length)return '';
 const widths=rows[0].length,cellWidth=Math.max(500,Math.floor((pageWidth*20-900)/widths));
 const borders='<w:tblBorders><w:top w:val="single" w:sz="4" w:color="AAB3C2"/><w:left w:val="single" w:sz="4" w:color="AAB3C2"/><w:bottom w:val="single" w:sz="4" w:color="AAB3C2"/><w:right w:val="single" w:sz="4" w:color="AAB3C2"/><w:insideH w:val="single" w:sz="3" w:color="D5DAE2"/><w:insideV w:val="single" w:sz="3" w:color="D5DAE2"/></w:tblBorders>';
 const grid=Array.from({length:widths},()=>`<w:gridCol w:w="${cellWidth}"/>`).join('');
 const body=rows.map((row,ri)=>`<w:tr>${row.map(v=>`<w:tc><w:tcPr><w:tcW w:w="${cellWidth}" w:type="dxa"/>${ri===0?'<w:shd w:fill="EAF0F8"/>':''}</w:tcPr><w:p><w:pPr><w:spacing w:after="20"/></w:pPr>${wordRun(v,{bold:ri===0,size:8.5})}</w:p></w:tc>`).join('')}</w:tr>`).join('');
 return `<w:tbl><w:tblPr><w:tblW w:w="${cellWidth*widths}" w:type="dxa"/><w:tblLayout w:type="fixed"/>${borders}</w:tblPr><w:tblGrid>${grid}</w:tblGrid>${body}</w:tbl>`;
}
// Bank-statement-specific reconstruction. Uses the PDF's detected text coordinates
// to rebuild a consistent seven-column native Word table instead of generic line tables.
function isBankTxnDate(text){
 const t=String(text||'').trim();
 return /^(?:0?[1-9]|[12]\d|3[01])\s+[A-Za-z]{3}(?:\s+20\d{2})?$/.test(t);
}
function bankStatementHeaderIndex(lines){
 return lines.findIndex(line=>{
  const t=lineText(line).toLowerCase().replace(/\s+/g,' ');
  return t.includes('txn date')&&t.includes('description')&&t.includes('balance')&&t.includes('debit');
 });
}
function bankStatementColumn(x,pageWidth){
 const scale=pageWidth/595;
 const cuts=[88,140,272,364,435,508].map(v=>v*scale);
 for(let i=0;i<cuts.length;i++)if(x<cuts[i])return i;
 return 6;
}
function bankStatementTable(rows,pageWidth){
 const labels=['Txn Date','Value Date','Description','Ref No./Cheque No.','Debit','Credit','Balance'];
 const data=[labels,...rows];
 const usableTwips=Math.max(7000,Math.round((pageWidth-42)*20));
 const ratios=[.095,.095,.245,.166,.125,.125,.149];
 const widths=ratios.map(v=>Math.round(usableTwips*v));
 widths[widths.length-1]+=usableTwips-widths.reduce((a,b)=>a+b,0);
 const grid=widths.map(w=>`<w:gridCol w:w="${w}"/>`).join('');
 const borders='<w:tblBorders><w:top w:val="single" w:sz="5" w:color="333333"/><w:left w:val="single" w:sz="5" w:color="333333"/><w:bottom w:val="single" w:sz="5" w:color="333333"/><w:right w:val="single" w:sz="5" w:color="333333"/><w:insideH w:val="single" w:sz="4" w:color="666666"/><w:insideV w:val="single" w:sz="4" w:color="666666"/></w:tblBorders>';
 const cellMargin='<w:tcMar><w:top w:w="35" w:type="dxa"/><w:left w:w="55" w:type="dxa"/><w:bottom w:w="35" w:type="dxa"/><w:right w:w="55" w:type="dxa"/></w:tcMar>';
 const trs=data.map((row,ri)=>{
  const cells=labels.map((_,ci)=>{
   const value=String(row[ci]||'').replace(/\s+/g,' ').trim();
   const align=ci>=4?'right':'left';
   return `<w:tc><w:tcPr><w:tcW w:w="${widths[ci]}" w:type="dxa"/>${cellMargin}</w:tcPr><w:p><w:pPr><w:jc w:val="${align}"/><w:spacing w:before="0" w:after="0" w:line="190" w:lineRule="auto"/></w:pPr>${wordRun(value,{bold:ri===0,size:ri===0?8:7.5})}</w:p></w:tc>`;
  }).join('');
  return `<w:tr><w:trPr><w:cantSplit/>${ri===0?'<w:tblHeader/>' : ''}</w:trPr>${cells}</w:tr>`;
 }).join('');
 return `<w:tbl><w:tblPr><w:tblW w:w="${usableTwips}" w:type="dxa"/><w:tblLayout w:type="fixed"/>${borders}<w:tblCellMar><w:top w:w="35" w:type="dxa"/><w:left w:w="55" w:type="dxa"/><w:bottom w:w="35" w:type="dxa"/><w:right w:w="55" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${trs}</w:tbl>`;
}
function bankAccountInfoTable(lines){
 const rows=[];let current=null;
 const known=/^(Account Name|Address|Date|Account Number|Account Description|Branch|Drawing Power|Interest Rate\(% p\.a\.\)|MOD Balance|CIF No\.|IFS Code|MICR Code|Nomination Registered|Balance as on)/i;
 for(const line of lines){
  const txt=lineText(line);if(!txt)continue;
  if(/Account Statement from/i.test(txt))continue;
  const colon=txt.indexOf(':');
  if(colon>0){
   const label=txt.slice(0,colon).trim().replace(/\s+/g,' '),value=txt.slice(colon+1).trim();
   if(known.test(label)){current=[label,value];rows.push(current);continue;}
  }
  if(current){current[1]=(current[1]+' '+txt).trim();}
 }
 if(!rows.length)return '';
 const tr=rows.map(([label,value])=>`<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="3100" w:type="dxa"/><w:tcMar><w:top w:w="12" w:type="dxa"/><w:bottom w:w="12" w:type="dxa"/></w:tcMar></w:tcPr><w:p><w:pPr><w:spacing w:after="0"/></w:pPr>${wordRun(label,{size:8})}</w:p></w:tc><w:tc><w:tcPr><w:tcW w:w="7800" w:type="dxa"/><w:tcMar><w:top w:w="12" w:type="dxa"/><w:bottom w:w="12" w:type="dxa"/></w:tcMar></w:tcPr><w:p><w:pPr><w:spacing w:after="0"/></w:pPr>${wordRun(value,{size:8})}</w:p></w:tc></w:tr>`).join('');
 return `<w:tbl><w:tblPr><w:tblW w:w="10900" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders></w:tblPr><w:tblGrid><w:gridCol w:w="3100"/><w:gridCol w:w="7800"/></w:tblGrid>${tr}</w:tbl>`;
}
function buildEditableBankStatementPage(lines,pageWidth){
 const headerIndex=bankStatementHeaderIndex(lines);
 if(headerIndex<0)return null;
 const before=lines.slice(0,headerIndex),after=lines.slice(headerIndex+1);
 const rows=[];let current=null;
 for(const line of after){
  const items=(line.items||[]).filter(it=>it.text&&it.text.trim());
  if(!items.length)continue;
  const dateItem=items.find(it=>bankStatementColumn(it.x,pageWidth)===0&&isBankTxnDate(it.text));
  if(dateItem){if(current)rows.push(current);current=Array(7).fill('');}
  if(!current)continue;
  for(const it of items){
   const col=bankStatementColumn(it.x,pageWidth),txt=String(it.text).trim();
   if(!txt)continue;
   current[col]=(current[col]?current[col]+' ':'')+txt;
  }
 }
 if(current)rows.push(current);
 // Ignore page footer/security notice lines; only transaction rows belong in this table.
 const validRows=rows.filter(r=>r.some(Boolean));
 if(!validRows.length)return null;
 let out='';
 if(before.length){
  const titleLine=before.find(l=>/Account Statement from/i.test(lineText(l)));
  const infoLines=before.filter(l=>!titleLine||l!==titleLine);
  out+=bankAccountInfoTable(infoLines);
  if(titleLine)out+=wordParagraph(lineText(titleLine),{bold:true,size:10,before:100,after:100});
 }
 out+=bankStatementTable(validRows,pageWidth);
 buildEditableBankStatementPage.lastWasTable=true;
 return out;
}

function buildEditablePage(lines,pageWidth){
 buildEditablePage.lastWasTable=false;
 const usable=lines.filter(line=>line.items?.some(item=>item.text&&item.text.trim()));
 if(!usable.length)return wordParagraph('[No selectable text on this page. See the visual reference appendix.]',{italic:true,size:9,color:'777777'});
 const anchors=inferTableColumns(usable,pageWidth);
 // Reconstruct only high-confidence multi-column tables. Ordinary legal prose is
 // kept as paragraphs to avoid turning nested clauses into misleading tables.
 if(anchors&&anchors.length>=3&&usable.length>=8){
  const candidateRows=[];let multiCellLines=0;
  for(const line of usable){const cells=lineToTableCells(line,anchors);const occupied=cells.filter(Boolean).length;if(occupied>=2)multiCellLines++;candidateRows.push(cells);}
  if(multiCellLines/usable.length>=.35&&candidateRows.length>=6){
   const rows=[];
   for(const cells of candidateRows){if(cells.every(x=>!x))continue;const occupied=cells.filter(Boolean).length;
    if(rows.length&&occupied===1&&!cells[0]){const ci=cells.findIndex(Boolean);if(ci>=0)rows[rows.length-1][ci]=(rows[rows.length-1][ci]+' '+cells[ci]).trim();}
    else rows.push(cells);
   }
   if(rows.length>=5){buildEditablePage.lastWasTable=true;return wordTable(rows,pageWidth);}
  }
 }
 let out='',previousY=null;
 for(const line of usable){
  const txt=lineText(line);if(!txt)continue;
  const avg=line.items.reduce((a,x)=>a+x.font,0)/line.items.length;
  const firstX=Math.min(...line.items.map(x=>x.x));
  const lastX=Math.max(...line.items.map(x=>x.x+(x.width||0)));
  const midpoint=(firstX+lastX)/2;
  const align=(line.items.length<=2&&Math.abs(midpoint-pageWidth/2)<pageWidth*.10)?'center':undefined;
  const bold=line.items.some(x=>/bold|black|heavy|semibold/i.test(x.fontName));
  const italic=line.items.some(x=>/italic|oblique/i.test(x.fontName));
  const gap=previousY===null?0:Math.max(0,previousY-line.y-avg);
  // Convert PDF point coordinates to Word twips. Use the observed baseline gap
  // instead of a fixed large paragraph spacing that can create pagination drift.
  const after=Math.max(0,Math.min(260,Math.round(gap*20)));
  const leftIndent=Math.max(0,(firstX-22)*20);
  out+=wordParagraph(txt,{size:avg,bold,italic,align,leftIndent,after});
  previousY=line.y;
 }
 return out||wordParagraph('[No readable text detected on this page.]',{italic:true,size:9,color:'777777'});
}
function docxPackageXml(hasImages){
 const defaults='<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+(hasImages?'<Default Extension="jpg" ContentType="image/jpeg"/>':'');
 return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">${defaults}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;
}
function docxStylesXml(){return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="18"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="60"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="18"/></w:rPr></w:style></w:styles>`;}
async function pdfToDocx(){
 const mode=$('wordMode')?.value||'visual',quality=Number($('wordImageQuality')?.value||1.45),includeSnapshots=mode==='editable'&&$('wordVisuals')?.value!=='no';
 const pdf=await getPdfJsDocument(files[0]);
 const range=($('wordPages')?.value||'').trim();
 const pageIndices=range?parsePages(range,pdf.numPages):Array.from({length:pdf.numPages},(_,i)=>i);
 if(!pageIndices.length)throw Error('Select at least one page to convert.');
 const zip=new JSZip(),media=zip.folder('word').folder('media'),rels=[];
 let body='',pageSize=null,relationshipIndex=1,extractedItems=0,tablePages=0;
 const first=await pdf.getPage(pageIndices[0]+1),firstViewport=first.getViewport({scale:1});
 pageSize={w:Math.round(firstViewport.width*20),h:Math.round(firstViewport.height*20),cx:Math.round(firstViewport.width*12700),cy:Math.round(firstViewport.height*12700)};
 if(mode==='visual'){
  for(let idx=0;idx<pageIndices.length;idx++){
   const pageNo=pageIndices[idx]+1,page=await pdf.getPage(pageNo),vp=page.getViewport({scale:quality});
   const canvas=document.createElement('canvas');canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
   await page.render({canvasContext:canvas.getContext('2d'),viewport:vp}).promise;
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.94));
   if(!blob)throw Error(`Could not render PDF page ${pageNo}. Try Standard image quality or a smaller page range.`);
   const name=`visual-page-${String(idx+1).padStart(4,'0')}.jpg`,rid=`rId${relationshipIndex++}`;media.file(name,await blob.arrayBuffer());
   rels.push(`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${name}"/>`);
   const pageBreak=idx===0?'':'<w:pageBreakBefore/>';
   body+=`<w:p><w:pPr>${pageBreak}<w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${pageSize.cx}" cy="${pageSize.cy}"/><wp:docPr id="${idx+1}" name="Original PDF page ${pageNo}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${idx+1}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${pageSize.cx}" cy="${pageSize.cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
   canvas.width=0;canvas.height=0;setProgress((idx+1)/pageIndices.length*85,`Preserving original page ${pageNo} (${idx+1} of ${pageIndices.length})`);
  }
 }else{
  for(let idx=0;idx<pageIndices.length;idx++){
   const pageNo=pageIndices[idx]+1,page=await pdf.getPage(pageNo),vp=page.getViewport({scale:1}),content=await page.getTextContent(),lines=groupPdfTextLines(content);
   extractedItems+=content.items.filter(x=>x.str&&x.str.trim()).length;
   if(idx>0)body+='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
   const bankPage=buildEditableBankStatementPage(lines,vp.width);
   if(bankPage){body+=bankPage;tablePages++;}
   else {body+=buildEditablePage(lines,vp.width);if(buildEditablePage.lastWasTable)tablePages++;}
   setProgress((idx+1)/pageIndices.length*(includeSnapshots?45:85),`Reconstructing editable page ${pageNo} (${idx+1} of ${pageIndices.length})`);
  }
  if(!extractedItems)throw Error('No selectable text was found. This PDF may be scanned or image-only. Use Preserve Original Layout or run OCR before choosing editable conversion.');
  if(includeSnapshots){
   body+=wordParagraph('Original PDF page images — visual reference appendix',{bold:true,size:16,align:'center',before:200,after:160});
   for(let idx=0;idx<pageIndices.length;idx++){
    const pageNo=pageIndices[idx]+1,page=await pdf.getPage(pageNo),vp=page.getViewport({scale:quality});
    const canvas=document.createElement('canvas');canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
    await page.render({canvasContext:canvas.getContext('2d'),viewport:vp}).promise;
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.92));
    if(!blob)throw Error(`Could not create reference image for page ${pageNo}. Disable the original-page appendix or choose Standard quality.`);
    const name=`reference-page-${String(idx+1).padStart(4,'0')}.jpg`,rid=`rId${relationshipIndex++}`;media.file(name,await blob.arrayBuffer());
    rels.push(`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${name}"/>`);
    const refScale=Math.min((pageSize.w-42)/pageSize.w,(pageSize.h-42)/pageSize.h),refCx=Math.round(pageSize.cx*refScale),refCy=Math.round(pageSize.cy*refScale);
    body+=`<w:p><w:pPr><w:pageBreakBefore/><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${refCx}" cy="${refCy}"/><wp:docPr id="${idx+1+pageIndices.length}" name="Reference page ${pageNo}" descr="Original PDF page ${pageNo}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${idx+1+pageIndices.length}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${refCx}" cy="${refCy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
    canvas.width=0;canvas.height=0;setProgress(45+(idx+1)/pageIndices.length*40,`Adding original page artwork ${pageNo} (${idx+1} of ${pageIndices.length})`);
   }
  }
 }
 const hasImages=relationshipIndex>1;
 zip.file('[Content_Types].xml',docxPackageXml(hasImages));
 zip.folder('_rels').file('.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
 const word=zip.folder('word');word.file('styles.xml',docxStylesXml());
 word.folder('_rels').file('document.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${rels.join('')}</Relationships>`);
 word.file('document.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}<w:sectPr><w:pgSz w:w="${pageSize.w}" w:h="${pageSize.h}"/><w:pgMar w:top="${mode==='visual'?0:360}" w:right="${mode==='visual'?0:420}" w:bottom="${mode==='visual'?0:360}" w:left="${mode==='visual'?0:420}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`);
 const blob=await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',compression:'DEFLATE',compressionOptions:{level:4}});
 const suffix=mode==='visual'?'visual-layout':'editable';downloadBlob(blob,safeName(files[0].name)+'-'+suffix+'.docx');
 if(mode==='visual')showMessage(`Visual-layout Word file created for ${pageIndices.length} page(s). Every page is retained as a separate high-resolution image, including diagrams, tables, charts and page design. Page contents are not individually editable.`, 'success');
 else showMessage(`Editable Word file created for ${pageIndices.length} page(s). Text is editable; high-confidence multi-column layouts are reconstructed as Word tables (${tablePages} page(s) detected). ${includeSnapshots?'A separate reference appendix preserves original diagrams, charts, scanned pages and page artwork.':'The visual appendix is disabled, so scanned pages and complex artwork may be omitted.'} This is a reconstructed document, not a pixel-identical conversion. Check legal text, tables and page references against the source PDF.`, 'success');
}
async function pdfToXlsx(){
 if(!files?.[0])throw Error('Please select a PDF file.');
 const pdf=await getPdfJsDocument(files[0]);
 if(!pdf.numPages)throw Error('No PDF pages were found.');
 const headers=['Txn Date','Value Date','Description','Ref No./Cheque No.','Debit','Credit','Balance'];
 const transactions=[];
 const extractedLines=[];
 let detectedPages=0;
 const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const parseAmount=s=>{
  const v=String(s||'').replace(/[₹,\s]/g,'').trim();
  if(!v)return '';
  return /^-?\d+(?:\.\d{1,2})?$/.test(v)?Number(v):String(s).trim();
 };
 const dateRe=/\b\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}\b/ig;
 const monthDateRe=/\b\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/ig;
 for(let pageNo=1;pageNo<=pdf.numPages;pageNo++){
  const page=await pdf.getPage(pageNo),content=await page.getTextContent();
  const items=content.items.filter(it=>it.str&&it.str.trim()&&it.transform);
  const lines=[];
  for(const it of items){
   const x=Number(it.transform[4]),y=Number(it.transform[5]);
   let line=lines.find(r=>Math.abs(r.y-y)<=2.8);
   if(!line){line={y,items:[]};lines.push(line);}
   line.items.push({x,y,str:it.str.trim(),width:Number(it.width)||0,height:Number(it.height)||0,fontName:String(it.fontName||'')});
  }
  lines.sort((a,b)=>b.y-a.y);
  lines.forEach(l=>l.items.sort((a,b)=>a.x-b.x));
  // Detect a bank-statement header even when date labels wrap across baselines.
  let headerStart=-1,headerEnd=-1,anchors=null;
  const required=['txn','value','description','debit','credit','balance'];
  for(let i=0;i<lines.length;i++){
   const cluster=[];
   for(let j=i;j<lines.length&&Math.abs(lines[j].y-lines[i].y)<=24;j++)cluster.push(...lines[j].items);
   const all=norm(cluster.map(v=>v.str).join(' '));
   if(!required.every(k=>all.includes(k))||(!all.includes('ref')&&!all.includes('cheque')))continue;
   const findX=re=>{const it=cluster.find(v=>re.test(norm(v.str)));return it?it.x:null;};
   const vals=[findX(/txn|transaction/),findX(/value/),findX(/description/),findX(/ref|cheque/),findX(/debit/),findX(/credit/),findX(/balance/)];
   if(vals.every(v=>v!==null)){
    headerStart=i;headerEnd=i;
    for(let j=i;j<lines.length&&Math.abs(lines[j].y-lines[i].y)<=24;j++)headerEnd=Math.max(headerEnd,j);
    anchors=vals;break;
   }
  }
  if(headerStart<0||!anchors){
   // General document fallback: group wrapped lines into readable paragraphs
   // and use PDF text size to identify headings instead of exporting one row
   // per baseline. This is suitable for policies, letters and reports.
   let currentSection='General',paragraph=null;
   const flushParagraph=()=>{
    if(paragraph&&paragraph.text.trim())extractedLines.push([pageNo,currentSection,paragraph.text.replace(/\s+/g,' ').trim()]);
    paragraph=null;
   };
   for(const ln of lines){
    const text=ln.items.map(v=>v.str).join(' ').replace(/[\u200b\ufeff]/g,'').replace(/\s+/g,' ').trim();
    if(!text)continue;
    const maxHeight=Math.max(...ln.items.map(v=>v.height||0),0);
    const isHeading=maxHeight>=12.5&&text.length<=130;
    const minX=Math.min(...ln.items.map(v=>v.x));
    if(isHeading){
     flushParagraph();
     currentSection=text;
     extractedLines.push([pageNo,currentSection,text]);
     continue;
    }
    if(paragraph&&Math.abs(paragraph.y-ln.y)<=19&&Math.abs(paragraph.x-minX)<=28){
     paragraph.text+=' '+text;
     paragraph.y=ln.y;
    }else{
     flushParagraph();
     paragraph={text,y:ln.y,x:minX};
    }
   }
   flushParagraph();
   setProgress(pageNo/pdf.numPages*85,`Structuring document content on page ${pageNo} of ${pdf.numPages}`);
   continue;
  }
  detectedPages++;
  const boundaries=anchors.map((x,i)=>i===0?-Infinity:(anchors[i-1]+x)/2);
  const getCol=x=>{let c=0;for(let i=1;i<boundaries.length;i++)if(x>=boundaries[i])c=i;return c;};
  const consumed=new Set();
  for(let li=headerEnd+1;li<lines.length;li++){
   if(consumed.has(li))continue;
   const rowLines=[];
   for(let j=li;j<lines.length&&Math.abs(lines[j].y-lines[li].y)<=19.5;j++){
    rowLines.push(lines[j]);consumed.add(j);
   }
   const rowItems=rowLines.flatMap(r=>r.items).sort((a,b)=>a.x-b.x);
   const cells=Array(7).fill('');
   for(const it of rowItems){
    const c=getCol(it.x);
    cells[c]+=(cells[c]?' ':'')+it.str;
   }
   const cleaned=cells.map(v=>v.replace(/\s+/g,' ').trim());
   if(!cleaned.some(Boolean))continue;
   const joined=norm(cleaned.join(' '));
   if(joined.includes('pleasedonotshare')||joined.includes('computergeneratedstatement'))continue;
   // Dates and their four-digit years are often on separate baselines.
   // Cluster neighbouring baselines into one transaction row before parsing.
   const dateZone=rowItems.filter(v=>v.x<anchors[2]).map(v=>v.str).join(' ');
   const dates=Array.from(dateZone.matchAll(new RegExp(dateRe.source,'ig'))).map(m=>m[0]);
   let txnDate='',valueDate='';
   if(dates.length>=2){txnDate=dates[0];valueDate=dates[1];}
   else{
    const fragments=Array.from(dateZone.matchAll(new RegExp(monthDateRe.source,'ig'))).map(m=>m[0]);
    const years=Array.from(dateZone.matchAll(/\b20\d{2}\b/g)).map(m=>m[0]);
    if(fragments.length>=2&&years.length>=2){txnDate=fragments[0]+' '+years[0];valueDate=fragments[1]+' '+years[1];}
   }
   if(txnDate&&valueDate){
    transactions.push([txnDate,valueDate,cleaned[2],cleaned[3],cleaned[4],cleaned[5],cleaned[6]]);
   }else if(transactions.length){
    for(let c=2;c<7;c++)if(cleaned[c])transactions[transactions.length-1][c]=(transactions[transactions.length-1][c]+' '+cleaned[c]).trim();
   }
  }
  setProgress(pageNo/pdf.numPages*85,`Recognising transactions on page ${pageNo} of ${pdf.numPages}`);
 }
 const wb=XLSX.utils.book_new();
 if(transactions.length){
  const output=[headers,...transactions.map(r=>[r[0],r[1],r[2],r[3],parseAmount(r[4]),parseAmount(r[5]),parseAmount(r[6])])];
  const ws=XLSX.utils.aoa_to_sheet(output);
  ws['!cols']=[{wch:14},{wch:14},{wch:48},{wch:24},{wch:15},{wch:15},{wch:16}];
  ws['!autofilter']={ref:`A1:G${output.length}`};ws['!freeze']={xSplit:0,ySplit:1};
  XLSX.utils.book_append_sheet(wb,ws,'Transactions');
  const bytes=XLSX.write(wb,{bookType:'xlsx',type:'array'});
  downloadBlob(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),safeName(files[0].name)+'.xlsx');
  showMessage(`Excel created with ${transactions.length} transaction rows across ${detectedPages} page(s). Verify descriptions and amounts against the source PDF.`, 'success');
 }else if(extractedLines.length){
  const ws=XLSX.utils.aoa_to_sheet([['Page','Section / Heading','Content'],...extractedLines]);
  ws['!cols']=[{wch:9},{wch:38},{wch:115}];
  ws['!autofilter']={ref:`A1:C${extractedLines.length+1}`};ws['!freeze']={xSplit:0,ySplit:1};
  XLSX.utils.book_append_sheet(wb,ws,'Document Content');
  const bytes=XLSX.write(wb,{bookType:'xlsx',type:'array'});
  downloadBlob(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),safeName(files[0].name)+'.xlsx');
  showMessage(`Excel created with ${extractedLines.length} structured content rows. This PDF did not contain a supported bank-transaction table; headings and wrapped paragraphs were grouped into a document worksheet.`, 'success');
 }else{
  throw Error('No selectable text or supported transaction table was found. This PDF may be image-only/scanned; OCR is not currently available in this conversion.');
 }
}
async function pdfToPowerPoint(){
 const PptxCtor=window.PptxGenJS||window.pptxgen;if(typeof PptxCtor!=='function')throw Error('PowerPoint export library did not load. Check your internet connection and reload the toolkit.');
 const scale=Number($('scale')?.value||1.5),canvases=await renderPdfPages(files[0],scale),pptx=new PptxCtor();
 const first=canvases[0],aspect=first.width/first.height,slideW=13.333,slideH=slideW/aspect;
 pptx.defineLayout({name:'PDF_CUSTOM',width:slideW,height:slideH});pptx.layout='PDF_CUSTOM';pptx.author='PDF Toolkit';pptx.subject='PDF pages converted to PowerPoint slides';pptx.title=safeName(files[0].name);
 for(let i=0;i<canvases.length;i++){
  const c=canvases[i],slide=pptx.addSlide();slide.background={color:'FFFFFF'};
  const data=c.toDataURL('image/png');slide.addImage({data,x:0,y:0,w:slideW,h:slideH});
  setProgress((i+1)/canvases.length*90,`Creating PowerPoint slide ${i+1} of ${canvases.length}`);c.width=0;c.height=0;
 }
 const blob=await pptx.write({outputType:'blob'});downloadBlob(blob,safeName(files[0].name)+'.pptx');
 showMessage('PowerPoint created. Each PDF page is a full-slide image, so the visual layout is retained but text and tables are not individually editable.','success');
}
function xmlText(el){return Array.from(el.getElementsByTagName('a:t')).map(n=>n.textContent||'').join('');}
function xmlAttr(el,name,def=0){return Number(el?.getAttribute(name)||def);}
function hexColor(node,fallback='000000'){
 if(!node)return fallback;const srgb=node.getElementsByTagName('a:srgbClr')[0];if(srgb)return (srgb.getAttribute('val')||fallback).replace('#','').toUpperCase();
 const scheme=node.getElementsByTagName('a:schemeClr')[0];if(scheme){const v=scheme.getAttribute('val');const map={tx1:'000000',dk1:'000000',lt1:'FFFFFF',bg1:'FFFFFF',accent1:'4472C4',accent2:'ED7D31',accent3:'A5A5A5',accent4:'FFC000',accent5:'5B9BD5',accent6:'70AD47'};return map[v]||fallback;}return fallback;
}
function relTarget(base,target){const parts=(base+'/'+target).split('/'),out=[];for(const p of parts){if(!p||p==='.')continue;if(p==='..')out.pop();else out.push(p);}return out.join('/');}
async function powerPointToPdf(){
 if(!files?.[0])throw Error('Please select a PowerPoint .pptx file.');
 if(typeof PDFDocument==='undefined')throw Error('PDF library did not load. Reload the toolkit and try again.');
 if(!('DecompressionStream' in window))throw Error('Your browser does not support the required local PowerPoint renderer. Please use a recent version of Chrome or Edge.');
 let renderer=null;
 try{
  setProgress(3,'Loading visual PowerPoint renderer');
  // Load the renderer only when this tool is used; all presentation processing remains in the browser.
  const mod=await import('https://cdn.jsdelivr.net/npm/pptx-browser@4.1.5/+esm');
  const PptxRenderer=mod.PptxRenderer||mod.default?.PptxRenderer;
  if(!PptxRenderer)throw Error('The PowerPoint rendering library could not be initialised.');
  renderer=new PptxRenderer();
  await renderer.load(files[0],(progress,message)=>{
   setProgress(5+Math.round(progress*10),message||'Reading PowerPoint');
  });
  const count=renderer.slideCount;
  if(!count)throw Error('No slides were found in this PowerPoint file.');
  // Read slide dimensions from the presentation package to retain the original aspect ratio.
  const zip=await JSZip.loadAsync(files[0]);
  const presFile=zip.file('ppt/presentation.xml');
  if(!presFile)throw Error('This is not a readable PowerPoint .pptx file. Legacy .ppt files are not supported.');
  const pres=new DOMParser().parseFromString(await presFile.async('text'),'application/xml');
  const sz=pres.getElementsByTagName('p:sldSz')[0];
  const pageW=xmlAttr(sz,'cx',9144000)/12700,pageH=xmlAttr(sz,'cy',5143500)/12700;
  const pdf=await PDFDocument.create();
  const renderWidth=2400;
  for(let i=0;i<count;i++){
   setProgress(15+Math.round((i/count)*78),`Rendering slide ${i+1} of ${count}`);
   const canvas=document.createElement('canvas');
   await renderer.renderSlide(i,canvas,renderWidth);
   if(!canvas.width||!canvas.height)throw Error(`Slide ${i+1} could not be rendered.`);
   const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error(`Could not export slide ${i+1} as an image.`)),'image/png'));
   const imageBytes=new Uint8Array(await blob.arrayBuffer());
   const image=await pdf.embedPng(imageBytes);
   const page=pdf.addPage([pageW,pageH]);
   page.drawImage(image,{x:0,y:0,width:pageW,height:pageH});
   canvas.width=1;canvas.height=1;
  }
  setProgress(96,'Creating PDF');
  const bytes=await pdf.save();
  downloadBlob(new Blob([bytes],{type:'application/pdf'}),safeName(files[0].name)+'.pdf');
  showMessage(`Visual PDF created with ${count} slide pages. Each page preserves the rendered slide appearance; page contents are image-based and not individually editable.`, 'success');
 }catch(err){
  throw Error(`PowerPoint visual conversion failed: ${err?.message||err}. Your original PPTX has not been uploaded to a conversion server.`);
 }finally{
  try{renderer?.destroy();}catch{}
 }
}

function wrapText(text,font,size,maxWidth){
 const words=String(text??'').replace(/\s+/g,' ').trim().split(' '),lines=[];let line='';
 for(const word of words){const candidate=line?line+' '+word:word;if(font.widthOfTextAtSize(candidate,size)>maxWidth&&line){lines.push(line);line=word;}else line=candidate;}
 if(line)lines.push(line);return lines.length?lines:[''];
}
async function excelToPdf(){
 if(typeof XLSX==='undefined')throw Error('Excel reader library did not load. Refresh the page and try again.');
 const wb=XLSX.read(await files[0].arrayBuffer(),{type:'array',cellDates:true});
 const out=await PDFDocument.create(),font=await out.embedFont(StandardFonts.Helvetica),bold=await out.embedFont(StandardFonts.HelveticaBold);
 // Standard PDF fonts use WinAnsi. Replace characters they cannot encode (for example →)
 // with readable ASCII equivalents so one special character cannot abort the whole workbook.
 const fallbackChars={'→':'->','←':'<-','↔':'<->','⇒':'->','⇐':'<=','⇔':'<=>','↑':'^','↓':'v','↗':'/','↘':'\\','•':'*','✓':'[OK]','✗':'[X]','₹':'INR '};
 const winAnsiSafe=value=>{let result='';for(const ch of String(value??'')){try{font.encodeText(ch);result+=ch;}catch(_){const replacement=fallbackChars[ch]??(ch.codePointAt(0)<=255?ch:'?');for(const r of replacement){try{font.encodeText(r);result+=r;}catch(__){result+='?';}}}}return result;};
 const pageW=842,pageH=595,margin=34,lineH=13;
 for(let si=0;si<wb.SheetNames.length;si++){
  const name=wb.SheetNames[si],safeSheetName=winAnsiSafe(name),ws=wb.Sheets[name],rows=XLSX.utils.sheet_to_json(ws,{header:1,raw:false,defval:''});
  if(!rows.length)continue;
  let page=out.addPage([pageW,pageH]),y=pageH-margin;
  page.drawText(`Worksheet: ${safeSheetName}`,{x:margin,y,size:14,font:bold});y-=24;
  const colCount=Math.max(1,...rows.map(r=>r.length)),colW=(pageW-2*margin)/colCount;
  for(let ri=0;ri<rows.length;ri++){
   const row=rows[ri]||[],wrapped=row.map(v=>wrapText(winAnsiSafe(v),font,7,colW-8)),height=Math.max(1,...wrapped.map(a=>a.length))*lineH+5;
   if(y-height<margin){page=out.addPage([pageW,pageH]);y=pageH-margin;page.drawText(`${name} (continued)`,{x:margin,y,size:11,font:bold});y-=20;}
   let x=margin;
   for(let ci=0;ci<colCount;ci++){const lines=wrapped[ci]||[''];for(let li=0;li<lines.length;li++)page.drawText(lines[li].slice(0,160),{x:x+4,y:y-11-li*lineH,size:7,font:ri===0?bold:font});page.drawRectangle({x,y:y-height+2,width:colW,height,borderWidth:.35,borderColor:rgb(.78,.81,.86)});x+=colW;}
   y-=height;
  }
  setProgress((si+1)/wb.SheetNames.length*85,`Converting worksheet ${si+1} of ${wb.SheetNames.length}`);
 }
 if(!out.getPageCount())out.addPage([pageW,pageH]);
 await savePdf(out,safeName(files[0].name)+'.pdf');
 showMessage('Excel workbook converted. Basic cell values and grid structure are included; complex styles, charts, formulas and print layouts may differ.','success');
}
async function wordToPdf(){
 if(typeof JSZip==='undefined')throw Error('DOCX reader library did not load. Refresh the page and try again.');
 if(typeof html2canvas==='undefined')throw Error('Page rendering library did not load. Refresh the page and try again.');
 const renderer=window.docxPreview||window.docx;
 if(!renderer||typeof renderer.renderAsync!=='function')
  throw Error('The Word layout renderer did not load. Check your internet connection and refresh the page.');
 const buffer=await files[0].arrayBuffer();
 const zip=await JSZip.loadAsync(buffer);
 if(!zip.file('word/document.xml'))throw Error('This is not a supported DOCX file. Upload a modern .docx document; legacy .doc files are not supported.');
 const wrapper=document.createElement('div');
 const styleHost=document.createElement('div');
 wrapper.className='docx-render-host';
 wrapper.style.cssText='position:fixed;left:-20000px;top:0;width:max-content;min-width:794px;background:#ffffff!important;z-index:-1;overflow:visible;padding:0!important;margin:0!important;';
 styleHost.style.cssText='position:fixed;left:-20000px;top:0;width:0;height:0;overflow:hidden;';
 document.body.append(wrapper,styleHost);
 try{
  await renderer.renderAsync(buffer,wrapper,styleHost,{
   className:'pdf-toolkit-docx',
   inWrapper:true,
   ignoreWidth:false,
   ignoreHeight:false,
   ignoreFonts:false,
   breakPages:true,
   ignoreLastRenderedPageBreak:false,
   renderHeaders:true,
   renderFooters:true,
   renderFootnotes:true,
   renderEndnotes:true,
   useBase64URL:true
  });
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  // docx-preview applies the configured className to each rendered Word page.
  // The previous code searched for section.docx even though className was
  // pdf-toolkit-docx; it therefore captured the whole document as one tall page.
  const pageNodes=[...wrapper.querySelectorAll('section.pdf-toolkit-docx')];
  const savedBreaks=(zip.file('word/document.xml')?((await zip.file('word/document.xml').async('string')).match(/<w:lastRenderedPageBreak\b/g)||[]).length:0);
  const expectedAtLeast=savedBreaks+1;
  if(!pageNodes.length)throw Error('The Word renderer did not return individual page sections. Please refresh and try again.');
  if(pageNodes.length<expectedAtLeast)throw Error(`Word pagination was not fully detected. The document indicates at least ${expectedAtLeast} pages, but the renderer produced ${pageNodes.length}. No PDF was created; please try saving the DOCX again from Microsoft Word.`);

  const out=await PDFDocument.create();
  for(let i=0;i<pageNodes.length;i++){
   const node=pageNodes[i];
   // Remove the grey viewer surround and page shadow from the exported capture.
   node.style.setProperty('background','#ffffff','important');
   node.style.setProperty('box-shadow','none','important');
   node.style.setProperty('border','0','important');
   node.style.setProperty('outline','none','important');
   node.style.setProperty('margin','0','important');
   node.style.setProperty('filter','none','important');
   const rect=node.getBoundingClientRect();
   if(!rect.width||!rect.height)continue;
   const canvas=await html2canvas(node,{
    backgroundColor:'#ffffff',
    scale:Math.min(2,Math.max(1,window.devicePixelRatio||1)),
    useCORS:true,
    allowTaint:false,
    logging:false,
    width:Math.ceil(rect.width),
    height:Math.ceil(rect.height),
    windowWidth:Math.max(document.documentElement.clientWidth,Math.ceil(rect.right)),
    scrollX:0,
    scrollY:0
   });
   const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Could not render Word page '+(i+1)+'.')),'image/jpeg',.94));
   const image=await out.embedJpg(await blob.arrayBuffer());
   // DOCX preview uses CSS pixels at 96 dpi; convert to PDF points at 72 dpi.
   const pageWidth=rect.width*.75,pageHeight=rect.height*.75;
   const page=out.addPage([pageWidth,pageHeight]);
   page.drawImage(image,{x:0,y:0,width:pageWidth,height:pageHeight});
   canvas.width=0;canvas.height=0;
   setProgress((i+1)/pageNodes.length*85,`Rendering Word page ${i+1} of ${pageNodes.length} (preserving page breaks, diagrams and images)`);
  }
  if(!out.getPageCount())throw Error('The Word document could not be rendered. Check that it contains visible page content.');
  await savePdf(out,safeName(files[0].name)+'.pdf');
  showMessage('Word document converted page by page. Word page breaks, embedded diagrams, pictures, tables and formatting are included as page images. Text in the PDF is not selectable/searchable; check the output for complex layouts and fonts.','success');
 }finally{
  wrapper.remove();styleHost.remove();
 }
}

async function imageToPdf(){const out=await PDFDocument.create();for(let i=0;i<files.length;i++){const f=files[i],buf=await f.arrayBuffer(),img=/png$/i.test(f.name)?await out.embedPng(buf):await out.embedJpg(buf),page=out.addPage([img.width,img.height]);page.drawImage(img,{x:0,y:0,width:img.width,height:img.height});setProgress((i+1)/files.length*85,'Adding image '+(i+1));}await savePdf(out,'images-to-pdf.pdf');}

async function htmlToPdf(){
 if(typeof html2canvas==='undefined')throw Error('HTML rendering library did not load. Refresh the page and try again.');
 const html=await files[0].text();
 if(!/<html[\s>]|<body[\s>]|<!doctype html/i.test(html))throw Error('The selected file does not appear to contain an HTML document.');
 const iframe=document.createElement('iframe');
 iframe.setAttribute('sandbox','allow-same-origin');
 iframe.style.cssText='position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;background:#fff';
 document.body.appendChild(iframe);
 try{
  iframe.srcdoc=html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,'');
  await new Promise((resolve,reject)=>{iframe.onload=resolve;setTimeout(()=>reject(new Error('Timed out while loading the HTML document.')),12000);});
  const body=iframe.contentDocument.body;
  if(!body)throw Error('Could not read the HTML document.');
  const canvas=await html2canvas(body,{scale:1.35,backgroundColor:'#ffffff',useCORS:false,logging:false,windowWidth:794});
  const out=await PDFDocument.create(),pageW=595.28,pageH=841.89;
  if(canvas.width*canvas.height>30000000)throw Error('This HTML page is too large to render safely. Reduce its content or images and try again.');
  const sliceHeight=Math.floor(canvas.width*pageH/pageW),total=Math.ceil(canvas.height/sliceHeight);
  for(let n=0;n<total;n++){
   const part=document.createElement('canvas');part.width=canvas.width;part.height=Math.min(sliceHeight,canvas.height-n*sliceHeight);
   part.getContext('2d').drawImage(canvas,0,n*sliceHeight,canvas.width,part.height,0,0,canvas.width,part.height);
   const blob=await new Promise(r=>part.toBlob(r,'image/jpeg',.92)),jpg=await out.embedJpg(await blob.arrayBuffer());
   const page=out.addPage([pageW,pageH]),height=pageW*part.height/part.width;
   page.drawImage(jpg,{x:0,y:pageH-height,width:pageW,height});
   part.width=0;part.height=0;setProgress((n+1)/total*85,`Rendering HTML page ${n+1} of ${total}`);
  }
  canvas.width=0;canvas.height=0;
  await savePdf(out,safeName(files[0].name)+'.pdf');
  showMessage('HTML converted to a rasterised PDF. Text is not selectable; JavaScript and some external images/fonts may not render.','success');
 }finally{iframe.remove();}
}
function renderCropControls(){
 cropSelection={x:5,y:5,w:90,h:90};
 $('toolOptions').innerHTML=`
  <div class="crop-instructions">
   <div class="crop-step"><span class="crop-step-number">1</span><div><strong>Choose the area you want to keep</strong><small>Drag the highlighted box on the page. Drag a corner handle to resize it. Everything outside the box will be cropped out.</small></div></div>
   <div class="crop-controls-row">
    <div class="field"><label for="cropPageNo">Preview page</label><input id="cropPageNo" type="number" min="1" value="1"><small class="hint">Choose a page to preview.</small></div>
    <fieldset class="field crop-apply-field"><legend>Apply crop to</legend>
     <label class="crop-radio-option"><input type="radio" name="cropApplyMode" value="single" checked><span><strong>Preview page only</strong><small>Only the page currently shown in the preview will be cropped.</small></span></label>
     <label class="crop-radio-option"><input type="radio" name="cropApplyMode" value="all"><span><strong>Entire PDF</strong><small>Apply the same proportional crop area to every page in the PDF.</small></span></label>
    </fieldset>
   </div>
   <div class="crop-preview-card">
    <div class="crop-preview-heading"><strong>Page preview</strong><span>Blue area = content to keep</span></div>
    <div id="cropPreview" class="crop-preview"><div class="crop-preview-empty">Upload a PDF to see its page here.</div></div>
   </div>
   <div class="crop-actions"><button type="button" class="secondary-btn" id="cropReset">Reset crop area</button><span id="cropDimensions" class="crop-dimensions">Selected area: 90% × 90%</span></div>
   <p class="crop-help-note">Tip: Choose Preview page only to crop just the page currently displayed, or Entire PDF to apply the same proportional crop to every page. Cropping changes the visible page area; it does not permanently erase hidden content.</p>
  </div>`;
 $('cropPageNo').addEventListener('change',refreshCropPreview);
 $('cropReset').addEventListener('click',()=>{cropSelection={x:5,y:5,w:90,h:90};updateCropOverlay();});
 refreshCropPreview();
}
function updateCropOverlay(){
 const overlay=$('cropSelectionOverlay');if(!overlay)return;
 overlay.style.left=cropSelection.x+'%';overlay.style.top=cropSelection.y+'%';
 overlay.style.width=cropSelection.w+'%';overlay.style.height=cropSelection.h+'%';
 const label=$('cropDimensions');if(label)label.textContent=`Selected area: ${cropSelection.w.toFixed(0)}% × ${cropSelection.h.toFixed(0)}%`;
}
async function refreshCropPreview(){
 const token=++cropPreviewToken,frame=$('cropPreview');if(!frame||!files[0])return;
 try{
  const pdf=await getPdfJsDocument(files[0]);
  if(token!==cropPreviewToken)return;
  const pageNo=Math.max(1,Math.min(pdf.numPages,Number($('cropPageNo').value)||1));
  $('cropPageNo').max=pdf.numPages;$('cropPageNo').value=pageNo;
  const page=await pdf.getPage(pageNo),vp=page.getViewport({scale:1.25,rotation:0});
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
  await page.render({canvasContext:canvas.getContext('2d'),viewport:vp,background:'#ffffff'}).promise;
  if(token!==cropPreviewToken)return;
  frame.innerHTML='';
  const stage=document.createElement('div');stage.className='crop-preview-stage';stage.style.aspectRatio=vp.width+'/'+vp.height;
  const pageCanvas=document.createElement('canvas');pageCanvas.width=canvas.width;pageCanvas.height=canvas.height;pageCanvas.className='crop-preview-page';
  pageCanvas.getContext('2d').drawImage(canvas,0,0);stage.appendChild(pageCanvas);
  const overlay=document.createElement('div');overlay.id='cropSelectionOverlay';overlay.className='crop-selection-overlay';
  ['nw','ne','sw','se'].forEach(pos=>{const handle=document.createElement('span');handle.className='crop-handle crop-handle-'+pos;handle.dataset.handle=pos;overlay.appendChild(handle);});
  stage.appendChild(overlay);frame.appendChild(stage);updateCropOverlay();
  let gesture=null;
  overlay.addEventListener('pointerdown',e=>{
   gesture={mode:e.target.dataset.handle||'move',x:e.clientX,y:e.clientY,selection:{...cropSelection}};
   overlay.setPointerCapture(e.pointerId);e.preventDefault();e.stopPropagation();
  });
  overlay.addEventListener('pointermove',e=>{
   if(!gesture)return;
   const rect=stage.getBoundingClientRect(),dx=(e.clientX-gesture.x)/rect.width*100,dy=(e.clientY-gesture.y)/rect.height*100,s=gesture.selection;
   let next={...s};
   if(gesture.mode==='move'){next.x=s.x+dx;next.y=s.y+dy;}
   else{
    if(gesture.mode.includes('w')){next.x=s.x+dx;next.w=s.w-dx;}
    if(gesture.mode.includes('e'))next.w=s.w+dx;
    if(gesture.mode.includes('n')){next.y=s.y+dy;next.h=s.h-dy;}
    if(gesture.mode.includes('s'))next.h=s.h+dy;
   }
   next.w=Math.max(10,next.w);next.h=Math.max(10,next.h);
   next.x=Math.max(0,Math.min(100-next.w,next.x));next.y=Math.max(0,Math.min(100-next.h,next.y));
   cropSelection=next;updateCropOverlay();
  });
  const end=()=>gesture=null;overlay.addEventListener('pointerup',end);overlay.addEventListener('pointercancel',end);
 }catch(e){if(token===cropPreviewToken)frame.innerHTML=`<div class="crop-preview-empty">${e.message||'Could not display this PDF page.'}</div>`;}
}

async function cropPdf(){
 if(!cropSelection)throw Error('Choose the area to keep using the page preview.');
 const pageNo=Math.max(1,Number($('cropPageNo').value)||1);
 const mode=document.querySelector('input[name="cropApplyMode"]:checked')?.value||'single';

 // Use the same visible page bounds that PDF.js uses for the preview.
 // MediaBox can be larger than CropBox; using MediaBox here shifts the
 // selected rectangle on PDFs that already have a CropBox.
 const pdfJsDoc=await getPdfJsDocument(files[0]);
 if(pageNo>pdfJsDoc.numPages)throw Error('Choose a valid preview page.');
 const doc=await loadPdf(files[0]);
 const pages=doc.getPages();
 if(pageNo>pages.length)throw Error('Choose a valid preview page.');

 const indices=mode==='all'?pages.map((_,i)=>i):[pageNo-1];
 for(const index of indices){
  const pdfJsPage=await pdfJsDoc.getPage(index+1);
  const view=pdfJsPage.view; // [xMin, yMin, xMax, yMax] in PDF user space
  const xMin=view[0], yMin=view[1], xMax=view[2], yMax=view[3];
  const pageWidth=xMax-xMin, pageHeight=yMax-yMin;
  const left=xMin+pageWidth*cropSelection.x/100;
  const right=xMin+pageWidth*(cropSelection.x+cropSelection.w)/100;
  const top=yMax-pageHeight*cropSelection.y/100;
  const bottom=yMax-pageHeight*(cropSelection.y+cropSelection.h)/100;
  const width=right-left, height=top-bottom;
  if(width<36||height<36)throw Error('The selected crop area is too small.');
  pages[index].setCropBox(left,bottom,width,height);
 }
 await savePdf(doc,'cropped.pdf');
 showMessage(mode==='all'
  ?`Crop applied to all ${indices.length} pages using the selected proportional area.`
  :`Crop applied only to preview page ${pageNo}. All other ${pages.length-1} page(s) remain unchanged.`, 'success');
}

let addTextPreviewToken=0;
function renderAddTextControls(){
 $('toolOptions').innerHTML=`
  <div class="addtext-layout">
   <div class="addtext-controls">
    <div class="addtext-step"><span>1</span><div><strong>Enter your text</strong><small>Type the text you want to add to the PDF.</small></div></div>
    <div class="field"><label for="textValue">Text to add</label><textarea id="textValue" rows="3" placeholder="Example: Prepared by Ruchika Jain&#10;Finance Department"></textarea><small class="hint">You can enter multiple lines. The text will be added as a new layer; existing PDF text will not be edited.</small></div>
    <div class="addtext-grid">
     <div class="field"><label for="pageNo">2. Page number</label><input id="pageNo" type="number" min="1" value="1"><small class="hint">Choose which PDF page to edit.</small></div>
     <div class="field"><label for="fontSize">3. Font size</label><input id="fontSize" type="number" min="6" max="96" value="14"><small class="hint">Size in PDF points.</small></div>
     <div class="field"><label for="fontColor">4. Text colour</label><input id="fontColor" type="color" value="#1f2937"></div>
     <div class="field"><label for="fontFace">5. Font style</label><select id="fontFace"><option value="Helvetica">Arial-like (Helvetica)</option><option value="HelveticaBold">Bold</option><option value="TimesRoman">Times New Roman-like</option><option value="Courier">Courier</option></select></div>
     <div class="field"><label for="textAlign">6. Alignment</label><select id="textAlign"><option value="left">Left</option><option value="center">Centre</option><option value="right">Right</option></select></div>
    </div>
    <div class="addtext-step"><span>7</span><div><strong>Position your text</strong><small>Drag the text on the page preview or adjust the position.</small></div></div>
    <div class="addtext-grid">
     <div class="field"><label for="textX">Horizontal position</label><input id="textX" type="range" min="0" max="90" value="8"><small class="hint"><span id="textXValue">8</span>% from left</small></div>
     <div class="field"><label for="textY">Vertical position</label><input id="textY" type="range" min="0" max="95" value="12"><small class="hint"><span id="textYValue">12</span>% from top</small></div>
    </div>
    <div class="addtext-note"><strong>How to use:</strong> Upload a PDF, enter your text, select the page, then drag the text in the preview to the required location. Click <em>Process PDF</em> when ready.</div>
   </div>
   <div class="addtext-preview-panel">
    <div class="addtext-preview-title"><strong>Live PDF preview</strong><span>Drag the text to position it</span></div>
    <div id="addTextPreview" class="addtext-preview"><div class="addtext-preview-empty">Your PDF page preview will appear here after you upload a PDF.</div></div>
   </div>
  </div>`;
 const update=()=>{['textX','textY'].forEach(id=>$(id+'Value').textContent=$(id).value);positionAddTextOverlay();};
 ['textX','textY'].forEach(id=>$(id).addEventListener('input',update));
 ['textValue','pageNo','fontSize','fontColor','fontFace','textAlign'].forEach(id=>$(id).addEventListener(id==='textValue'?'input':'change',()=>refreshAddTextPreview()));
}
function positionAddTextOverlay(){
 const el=$('addTextOverlay');if(!el)return;
 el.style.left=$('textX').value+'%';el.style.top=$('textY').value+'%';
 el.style.color=$('fontColor').value;el.style.fontSize=Math.max(6,Number($('fontSize').value)||14)+'px';
 el.style.fontWeight=$('fontFace').value==='HelveticaBold'?'700':'400';
 el.style.fontFamily=$('fontFace').value==='TimesRoman'?'Georgia,serif':$('fontFace').value==='Courier'?'monospace':'Arial,sans-serif';
 el.style.textAlign=$('textAlign').value;
 el.textContent=$('textValue').value||'Your text will appear here';
}
async function refreshAddTextPreview(){
 const token=++addTextPreviewToken,frame=$('addTextPreview');
 if(!frame||!files[0])return;
 try{
  const n=Math.max(1,Number($('pageNo').value)||1);
  const pdf=await getPdfJsDocument(files[0]);
  if(token!==addTextPreviewToken)return;
  if(n>pdf.numPages)throw Error('Page number exceeds the PDF page count.');
  const page=await pdf.getPage(n),vp=page.getViewport({scale:1.15}),canvas=document.createElement('canvas');
  canvas.width=vp.width;canvas.height=vp.height;
  await page.render({canvasContext:canvas.getContext('2d'),viewport:vp,background:'#ffffff'}).promise;
  if(token!==addTextPreviewToken)return;
  frame.innerHTML='';
  const stage=document.createElement('div');stage.className='addtext-preview-stage';stage.style.aspectRatio=vp.width+'/'+vp.height;
  const pageCanvas=document.createElement('canvas');pageCanvas.width=canvas.width;pageCanvas.height=canvas.height;pageCanvas.className='addtext-preview-page';pageCanvas.getContext('2d').drawImage(canvas,0,0);stage.appendChild(pageCanvas);
  const overlay=document.createElement('div');overlay.id='addTextOverlay';overlay.className='addtext-overlay';overlay.style.cssText='left:8%;top:12%;';stage.appendChild(overlay);frame.appendChild(stage);
  positionAddTextOverlay();
  let dragging=false,sx=0,sy=0,left=0,top=0;
  overlay.addEventListener('pointerdown',e=>{dragging=true;overlay.setPointerCapture(e.pointerId);sx=e.clientX;sy=e.clientY;left=Number($('textX').value);top=Number($('textY').value);e.preventDefault();});
  overlay.addEventListener('pointermove',e=>{if(!dragging)return;const dx=(e.clientX-sx)/stage.clientWidth*100,dy=(e.clientY-sy)/stage.clientHeight*100;$('textX').value=Math.max(0,Math.min(90,left+dx));$('textY').value=Math.max(0,Math.min(95,top+dy));$('textXValue').textContent=$('textX').value;$('textYValue').textContent=$('textY').value;positionAddTextOverlay();});
  overlay.addEventListener('pointerup',()=>dragging=false);overlay.addEventListener('pointercancel',()=>dragging=false);
 }catch(e){if(token===addTextPreviewToken)frame.innerHTML='<div class="addtext-preview-empty">'+(e.message||'Unable to display this page preview.')+'</div>';}
}
async function addText(){
 if(!files[0])throw Error('Upload a PDF first.');
 const value=$('textValue').value.trim();if(!value)throw Error('Enter the text you want to add.');
 const doc=await loadPdf(files[0]),i=Number($('pageNo').value)-1;
 if(i<0||i>=doc.getPageCount())throw Error('Page number is outside the document.');
 const p=doc.getPage(i),fontSize=Math.max(6,Math.min(96,Number($('fontSize').value)||14));
 const fontMap={Helvetica:StandardFonts.Helvetica,HelveticaBold:StandardFonts.HelveticaBold,TimesRoman:StandardFonts.TimesRoman,Courier:StandardFonts.Courier};
 const font=await doc.embedFont(fontMap[$('fontFace').value]||StandardFonts.Helvetica);
 const hex=$('fontColor').value.replace('#','');
 const color=rgb(parseInt(hex.slice(0,2),16)/255,parseInt(hex.slice(2,4),16)/255,parseInt(hex.slice(4,6),16)/255);
 const size=p.getSize(),x=Math.max(0,Math.min(size.width-10,Number($('textX').value)/100*size.width));
 const top=Number($('textY').value)/100*size.height;
 const lines=value.split(/\r?\n/),lineHeight=fontSize*1.25;
 const widths=lines.map(line=>font.widthOfTextAtSize(line,fontSize));
 const maxWidth=Math.max(1,Math.max(...widths,0));
 const align=$('textAlign').value;
 lines.forEach((line,j)=>{
  let dx=0;if(align==='center')dx=(maxWidth-widths[j])/2;else if(align==='right')dx=maxWidth-widths[j];
  const y=size.height-top-fontSize-j*lineHeight;
  p.drawText(line,{x:x-dx,y,size:fontSize,font,color});
 });
 await savePdf(doc,'text-added.pdf');
}
async function pageNumbers(){const doc=await loadPdf(files[0]),font=await doc.embedFont(StandardFonts.Helvetica);doc.getPages().forEach((p,i)=>{const w=p.getWidth(),h=p.getHeight(),txt=String(i+1),pos=$('position').value;let x=(w-font.widthOfTextAtSize(txt,10))/2,y=24;if(pos==='bottom-right')x=w-45;if(pos==='top-right'){x=w-45;y=h-24;}p.drawText(txt,{x,y,size:10,font,color:rgb(.35,.38,.43)});});await savePdf(doc,'page-numbered.pdf');}
async function watermark(){const doc=await loadPdf(files[0]),font=await doc.embedFont(StandardFonts.HelveticaBold),txt=$('watermarkText').value||'CONFIDENTIAL';doc.getPages().forEach(p=>{p.drawText(txt,{x:p.getWidth()*.18,y:p.getHeight()*.48,size:38,font,color:rgb(.65,.65,.65),opacity:.24,rotate:degrees(35)});});await savePdf(doc,'watermarked.pdf');}
async function headerFooter(){const doc=await loadPdf(files[0]),font=await doc.embedFont(StandardFonts.Helvetica);doc.getPages().forEach(p=>{if($('headerText').value)p.drawText($('headerText').value,{x:40,y:p.getHeight()-25,size:9,font,color:rgb(.25,.25,.3)});if($('footerText').value)p.drawText($('footerText').value,{x:40,y:18,size:9,font,color:rgb(.25,.25,.3)});});await savePdf(doc,'header-footer.pdf');}
let insertPreviewToken=0,insertImageUrl=null;
function insertImageControls(){
 $('toolOptions').innerHTML=`
  <div class="field"><label for="pageNo">PDF page</label><input id="pageNo" type="number" min="1" value="1"><small class="hint">Choose the page where the image should appear.</small></div>
  <div class="field"><label for="imgWidth">Image width (% of page)</label><input id="imgWidth" type="range" min="5" max="85" value="28"><small class="hint"><span id="imgWidthValue">28</span>% of page width. Height adjusts automatically.</small></div>
  <div class="field"><label for="imgX">Horizontal position</label><input id="imgX" type="range" min="0" max="100" value="8"><small class="hint">Left edge: <span id="imgXValue">8</span>% from left.</small></div>
  <div class="field"><label for="imgY">Vertical position</label><input id="imgY" type="range" min="0" max="100" value="8"><small class="hint">Bottom edge: <span id="imgYValue">8</span>% from bottom.</small></div>
  <div class="insert-preview-wrap">
   <div class="insert-preview-heading"><strong>Placement preview</strong><span>Drag the image to position it</span></div>
   <div id="insertPreview" class="insert-preview"><div class="insert-preview-empty">Upload your PDF and image to see the page preview.</div></div>
  </div>`;
 ['imgWidth','imgX','imgY'].forEach(id=>$(id).addEventListener('input',()=>{
  $(id+'Value').textContent=$(id).value;
  positionInsertOverlay();
 }));
 $('pageNo').addEventListener('change',refreshInsertImagePreview);
}
function positionInsertOverlay(){
 const frame=$('insertPreview'),img=$('insertPreviewImage');
 if(!frame||!img)return;
 img.style.width=$('imgWidth').value+'%';
 img.style.left=$('imgX').value+'%';
 img.style.bottom=$('imgY').value+'%';
}
async function refreshInsertImagePreview(){
 const token=++insertPreviewToken,frame=$('insertPreview');
 if(!frame||!files[0])return;
 if(files.length<2){frame.innerHTML='<div class="insert-preview-empty">Upload the PDF first, then add one JPG or PNG image.</div>';return;}
 try{
  const pageNum=Math.max(1,Number($('pageNo').value)||1);
  const pdf=await getPdfJsDocument(files[0]);
  if(token!==insertPreviewToken)return;
  if(pageNum>pdf.numPages)throw Error('Page number exceeds the PDF page count.');
  const page=await pdf.getPage(pageNum),vp=page.getViewport({scale:1.15});
  const canvas=document.createElement('canvas');canvas.width=vp.width;canvas.height=vp.height;
  await page.render({canvasContext:canvas.getContext('2d'),viewport:vp}).promise;
  if(token!==insertPreviewToken)return;
  const url=URL.createObjectURL(files[1]);
  if(insertImageUrl)URL.revokeObjectURL(insertImageUrl);
  insertImageUrl=url;
  frame.innerHTML='';
  const stage=document.createElement('div');stage.className='insert-preview-stage';
  stage.style.aspectRatio=vp.width+'/'+vp.height;
  const pageCanvas=document.createElement('canvas');pageCanvas.width=canvas.width;pageCanvas.height=canvas.height;
  pageCanvas.className='insert-preview-page';
  pageCanvas.getContext('2d').drawImage(canvas,0,0);
  stage.appendChild(pageCanvas);
  const overlay=document.createElement('img');overlay.id='insertPreviewImage';overlay.src=url;overlay.draggable=false;
  overlay.style.cssText='position:absolute;left:8%;bottom:8%;width:28%;height:auto;max-width:none;cursor:move;touch-action:none;user-select:none;';
  stage.appendChild(overlay);frame.appendChild(stage);
  positionInsertOverlay();
  let dragging=false,startX=0,startY=0,startLeft=0,startBottom=0;
  overlay.addEventListener('pointerdown',e=>{
   dragging=true;overlay.setPointerCapture(e.pointerId);
   const r=stage.getBoundingClientRect();startX=e.clientX;startY=e.clientY;
   startLeft=parseFloat($('imgX').value);startBottom=parseFloat($('imgY').value);
   overlay.dataset.stageWidth=r.width;overlay.dataset.stageHeight=r.height;
   e.preventDefault();
  });
  overlay.addEventListener('pointermove',e=>{
   if(!dragging)return;
   const dx=(e.clientX-startX)/stage.clientWidth*100;
   const dy=(startY-e.clientY)/stage.clientHeight*100;
   $('imgX').value=Math.max(0,Math.min(100-parseFloat($('imgWidth').value),startLeft+dx));
   $('imgY').value=Math.max(0,Math.min(95,startBottom+dy));
   $('imgXValue').textContent=$('imgX').value;
   $('imgYValue').textContent=$('imgY').value;
   positionInsertOverlay();
  });
  overlay.addEventListener('pointerup',()=>dragging=false);
  overlay.addEventListener('pointercancel',()=>dragging=false);
 }catch(e){if(token===insertPreviewToken)frame.innerHTML='<div class="insert-preview-empty">'+(e.message||'Could not render preview.')+'</div>';}
}
async function trimGreyPageSurround(doc,file){
 if(typeof pdfjsLib==='undefined')return;
 const pdf=await getPdfJsDocument(file);
 for(let i=0;i<Math.min(pdf.numPages,doc.getPageCount());i++){
  const pg=await pdf.getPage(i+1),vp=pg.getViewport({scale:1});
  const c=document.createElement('canvas');c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);
  await pg.render({canvasContext:c.getContext('2d'),viewport:vp,background:'#ffffff'}).promise;
  const {data,width,height}=c.getContext('2d').getImageData(0,0,c.width,c.height);
  const white=(x,y)=>{const k=(y*width+x)*4;return data[k]>245&&data[k+1]>245&&data[k+2]>245;};
  const rowRatio=y=>{let n=0;for(let x=0;x<width;x+=Math.max(1,Math.floor(width/250)))if(white(x,y))n++;return n/Math.ceil(width/Math.max(1,Math.floor(width/250)));};
  const colRatio=x=>{let n=0;for(let y=0;y<height;y+=Math.max(1,Math.floor(height/250)))if(white(x,y))n++;return n/Math.ceil(height/Math.max(1,Math.floor(height/250)));};
  let top=0,bottom=height-1,left=0,right=width-1;
  while(top<height*.15&&rowRatio(top)<.72)top++;
  while(bottom>height*.85&&rowRatio(bottom)<.72)bottom--;
  while(left<width*.15&&colRatio(left)<.72)left++;
  while(right>width*.85&&colRatio(right)<.72)right--;
  c.width=0;c.height=0;
  const insetX=left/width,insetY=top/height,insetW=(right-left+1)/width,insetH=(bottom-top+1)/height;
  // Only trim when all four edges show a clear, broad grey surround.
  if(insetX>.005&&insetY>.005&&insetX<.15&&insetY<.15&&insetW>.7&&insetH>.7){
   const page=doc.getPage(i),size=page.getSize();
   const x=insetX*size.width,y=(1-insetY-insetH)*size.height,w=insetW*size.width,h=insetH*size.height;
   page.setMediaBox(x,y,w,h);page.setCropBox(x,y,w,h);
  }
 }
}
async function insertImage(){
 if(files.length<2)throw Error('Upload the PDF first, then add one JPG or PNG image.');
 const doc=await loadPdf(files[0]),pageIndex=Number($('pageNo').value)-1;
 if(pageIndex<0||pageIndex>=doc.getPageCount())throw Error('Invalid target page.');
 const widthPct=Number($('imgWidth').value)/100,xPct=Number($('imgX').value)/100,yPct=Number($('imgY').value)/100;
 const imgFile=files[1],bytes=await imgFile.arrayBuffer(),img=/png$/i.test(imgFile.name)?await doc.embedPng(bytes):await doc.embedJpg(bytes);
 await trimGreyPageSurround(doc,files[0]);
 const page=doc.getPage(pageIndex),size=page.getSize(),w=size.width*widthPct,h=img.height*w/img.width;
 const x=Math.max(0,Math.min(size.width-w,xPct*size.width));
 const y=Math.max(0,Math.min(size.height-h,yPct*size.height));
 page.drawImage(img,{x,y,width:w,height:h});
 await savePdf(doc,'image-inserted.pdf');
}
// ---- Password protection: genuine PDF AES-256 (ISO 32000-2, revision 6) encryption via WebCrypto ----
const pdfEnc=(()=>{
 const subtle=()=>{const s=(globalThis.crypto||{}).subtle;if(!s)throw Error('Encryption needs a secure browser context (Web Crypto). Open the toolkit in a current Chrome, Edge, Firefox or Safari.');return s;};
 const concat=(...a)=>{const o=new Uint8Array(a.reduce((n,x)=>n+x.length,0));let p=0;a.forEach(x=>{o.set(x,p);p+=x.length;});return o;};
 const rand=n=>crypto.getRandomValues(new Uint8Array(n));
 const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
 // AES-CBC without padding (input must be block aligned): WebCrypto always pads, so drop the extra block.
 async function cbcNoPad(keyBytes,iv,data){const k=await subtle().importKey('raw',keyBytes,'AES-CBC',false,['encrypt']);return new Uint8Array(await subtle().encrypt({name:'AES-CBC',iv},k,data)).slice(0,data.length);}
 async function hashR6(pw,salt,udata){
  let K=new Uint8Array(await subtle().digest('SHA-256',concat(pw,salt,udata)));
  for(let i=0;;i++){
   const one=concat(pw,K,udata),K1=new Uint8Array(one.length*64);for(let j=0;j<64;j++)K1.set(one,j*one.length);
   const E=await cbcNoPad(K.slice(0,16),K.slice(16,32),K1);
   let mod=0;for(let j=0;j<16;j++)mod+=E[j];mod%=3;
   K=new Uint8Array(await subtle().digest(mod===0?'SHA-256':mod===1?'SHA-384':'SHA-512',E));
   if(i>=63&&E[E.length-1]<=i-31)break;
  }
  return K.slice(0,32);
 }
 const pwBytes=s=>new TextEncoder().encode(String(s).normalize('NFKC')).slice(0,127);
 async function build(userPw,ownerPw,P,fileKey){
  const zero=new Uint8Array(16),u=pwBytes(userPw),o=pwBytes(ownerPw);
  const uVS=rand(8),uKS=rand(8);
  const U=concat(await hashR6(u,uVS,new Uint8Array(0)),uVS,uKS);
  const UE=await cbcNoPad(await hashR6(u,uKS,new Uint8Array(0)),zero,fileKey);
  const oVS=rand(8),oKS=rand(8);
  const O=concat(await hashR6(o,oVS,U),oVS,oKS);
  const OE=await cbcNoPad(await hashR6(o,oKS,U),zero,fileKey);
  const perms=new Uint8Array(16),dv=new DataView(perms.buffer);
  dv.setUint32(0,P>>>0,true);dv.setUint32(4,0xFFFFFFFF,true);perms[8]=0x54;perms[9]=0x61;perms[10]=0x64;perms[11]=0x62;perms.set(rand(4),12);
  const Perms=await cbcNoPad(fileKey,zero,perms);
  return {U,UE,O,OE,Perms};
 }
 // opts: {userPassword, ownerPassword, allowPrint, allowCopy, allowModify}
 async function encrypt(doc,opts){
  const {PDFName,PDFNumber,PDFHexString,PDFString,PDFDict,PDFArray,PDFRawStream,PDFStream}=PDFLib;
  const ctx=doc.context,fileKey=rand(32);
  const key=await subtle().importKey('raw',fileKey,'AES-CBC',false,['encrypt']);
  const enc=async bytes=>{const iv=rand(16);return concat(iv,new Uint8Array(await subtle().encrypt({name:'AES-CBC',iv},key,bytes)));};
  const encStr=async s=>PDFHexString.of(hex(await enc(s.asBytes())));
  async function walk(v){
   if(v instanceof PDFString||v instanceof PDFHexString)return encStr(v);
   if(v instanceof PDFDict){for(const [k,x] of v.entries()){const n=await walk(x);if(n!==x)v.set(k,n);}return v;}
   if(v instanceof PDFArray){for(let i=0;i<v.size();i++){const x=v.get(i),n=await walk(x);if(n!==x)v.set(i,n);}return v;}
   return v;
  }
  for(const [ref,obj] of ctx.enumerateIndirectObjects()){
   if(obj instanceof PDFStream){
    const t=obj.dict.get(PDFName.of('Type'));
    if(t===PDFName.of('XRef')||t===PDFName.of('ObjStm'))continue;
    await walk(obj.dict);
    ctx.assign(ref,PDFRawStream.of(obj.dict,await enc(obj.getContents())));
   }else{
    const n=await walk(obj);
    if(n!==obj)ctx.assign(ref,n);
   }
  }
  // Permission flags (bits 7-8 and 13-32 reserved as 1; accessibility extraction always allowed)
  let P=0xFFFFF0C0|512;
  if(opts.allowPrint)P|=4|2048;
  if(opts.allowCopy)P|=16;
  if(opts.allowModify)P|=8|32|256|1024;
  P|=0;
  const owner=opts.ownerPassword||hex(rand(24));
  const e=await build(opts.userPassword,owner,P,fileKey);
  const cf=ctx.obj({StdCF:{AuthEvent:'DocOpen',CFM:'AESV3',Length:32}});
  const encDict=ctx.obj({Filter:'Standard',V:5,R:6,Length:256,P:P|0,CF:cf,StmF:'StdCF',StrF:'StdCF'});
  encDict.set(PDFName.of('O'),PDFHexString.of(hex(e.O)));
  encDict.set(PDFName.of('U'),PDFHexString.of(hex(e.U)));
  encDict.set(PDFName.of('OE'),PDFHexString.of(hex(e.OE)));
  encDict.set(PDFName.of('UE'),PDFHexString.of(hex(e.UE)));
  encDict.set(PDFName.of('Perms'),PDFHexString.of(hex(e.Perms)));
  encDict.set(PDFName.of('EncryptMetadata'),ctx.obj(true));
  ctx.trailerInfo.Encrypt=ctx.register(encDict);
  const id=PDFHexString.of(hex(rand(16)));
  ctx.trailerInfo.ID=ctx.obj([id,id]);
  return doc.save({useObjectStreams:false});
 }
 return {encrypt};
})();
async function protectPdf(){
 const pw=$('protectPassword').value,pw2=$('protectPassword2').value;
 if(!pw)throw Error('Enter a password to protect the PDF.');
 if(pw!==pw2)throw Error('The two passwords do not match.');
 if(new TextEncoder().encode(pw).length>127)throw Error('Passwords are limited to 127 bytes.');
 const doc=await loadPdf(files[0]);
 setProgress(30,'Encrypting with AES-256…');
 const bytes=await pdfEnc.encrypt(doc,{userPassword:pw,ownerPassword:$('protectOwnerPassword').value,allowPrint:$('protectPrint').value==='yes',allowCopy:$('protectCopy').value==='yes',allowModify:$('protectModify').value==='yes'});
 setProgress(95,'Saving…');
 downloadBlob(new Blob([bytes],{type:'application/pdf'}),safeName(files[0].name)+'-protected.pdf');
 showMessage('Protected PDF created with AES-256 encryption. Keep your password safe: it cannot be recovered.','success');
}
async function unlockPdf(){const password=$('pdfPassword').value;if(!password)throw Error('Enter the document password.');const task=pdfjsLib.getDocument({data:await files[0].arrayBuffer(),password});let pdf;try{pdf=await task.promise}catch(e){throw Error(e.name==='PasswordException'?'The password was incorrect or the PDF uses unsupported encryption.':'Unable to open this PDF: '+e.message)}const out=await PDFDocument.create();for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n),viewport=page.getViewport({scale:1.5}),canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;const jpg=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.88)),img=await out.embedJpg(await jpg.arrayBuffer()),p=out.addPage([img.width,img.height]);p.drawImage(img,{x:0,y:0,width:img.width,height:img.height});canvas.width=0;canvas.height=0;setProgress(n/pdf.numPages*85,'Creating authorised copy: page '+n);}await savePdf(out,'unlocked-raster-copy.pdf');showMessage('A rasterised copy was created after opening with the supplied password. Text selection, links, forms and accessibility structure are not retained.','success');}
async function run(){if(!active||!files.length)return; $('runBtn').disabled=true;$('message').classList.add('hidden');$('downloadArea').classList.add('hidden');setProgress(2,'Starting…');try{await active.run();setProgress(100,'Complete');if(!$('message').classList.contains('success'))showMessage('Processing completed. Your download should be available.','success');}catch(e){showMessage(e.message||'Processing failed. Check the file and try again.','error');}finally{$('runBtn').disabled=false;setTimeout(clearProgress,1800);}}
$('toolSearch').addEventListener('input',e=>renderSections(e.target.value));
function setActiveNav(button){
 document.querySelectorAll('.nav-item').forEach(x=>x.classList.remove('active'));
 if(button)button.classList.add('active');
}
function showCategory(category,button){
 $('megaMenu').classList.add('hidden');renderSections($('toolSearch').value,category);
 $('dashboardView').classList.remove('hidden');$('workspace').classList.add('hidden');
 setActiveNav(button);
}
document.querySelectorAll('.nav-item[data-category]').forEach(b=>b.addEventListener('click',()=>showCategory(b.dataset.category,b)));
document.querySelectorAll('[data-tool-shortcut]').forEach(b=>b.addEventListener('click',()=>openTool(b.dataset.toolShortcut)));
const allToolsButton=document.querySelector('[data-view="home"]');
const megaMenu=$('megaMenu'),megaInner=$('megaMenuInner');
const megaGroups=[
 {title:'ORGANIZE PDF',items:[['merge','Merge PDF'],['split','Split PDF'],['delete','Remove pages'],['extract','Extract pages'],['reorder','Organize PDF'],['duplicate','Duplicate pages']]},
 {title:'OPTIMIZE PDF',items:[['compress','Compress PDF']]},
 {title:'CONVERT TO PDF',items:[['imagepdf','JPG to PDF'],['pngpdf','PNG to PDF'],['wordpdf','WORD to PDF'],['excelpdf','EXCEL to PDF'],['powerpointpdf','POWERPOINT to PDF']]},
 {title:'CONVERT FROM PDF',items:[['jpg','PDF to JPG'],['png','PDF to PNG'],['docx','PDF to WORD'],['xlsx','PDF to EXCEL'],['pptx','PDF to POWERPOINT'],['text','PDF to TEXT']]},
 {title:'EDIT PDF',items:[['rotatepdf','Rotate PDF'],['pagenum','Add page numbers'],['watermark','Add watermark'],['crop','Crop PDF'],['addtext','Edit PDF'],['insertimage','Insert image'],['header','Header & footer'],['annotate','Basic annotation']]},
 {title:'PDF SECURITY',items:[['unlock','Unlock PDF'],['protect','Protect PDF']]}
];
const menuIconClass={organise:'icon-coral',convert:'icon-blue',edit:'icon-violet',protect:'icon-green'};
function buildMegaMenu(){
 megaInner.innerHTML='';
 megaGroups.forEach(group=>{
  const col=document.createElement('section');col.className='mega-column';
  const title=document.createElement('h3');title.textContent=group.title;col.appendChild(title);
  group.items.forEach(([id,label])=>{
   const tool=tools.find(t=>t.id===id);if(!tool)return;
   const btn=document.createElement('button');btn.className='mega-tool';
   const color=tool.cat==='organise'?'icon-coral':tool.cat==='protect'?'icon-green':tool.cat==='edit'?'icon-violet':(id==='wordpdf'?'icon-word':id==='excelpdf'?'icon-excel':'icon-blue');
   btn.innerHTML=`<span class="mega-icon ${color}">${toolIconSvg(id)}</span><span>${label}</span>`;
   btn.addEventListener('click',()=>openTool(id));col.appendChild(btn);
  });
  megaInner.appendChild(col);
 });
}
buildMegaMenu();
function closeMegaMenu(){megaMenu.classList.add('hidden');allToolsButton.setAttribute('aria-expanded','false');}
allToolsButton.setAttribute('aria-expanded','false');
allToolsButton.onclick=e=>{
 e.preventDefault();e.stopPropagation();
 const isAllMenuOpen=!megaMenu.classList.contains('hidden')&&!megaMenu.classList.contains('category-mega-menu');
 if(isAllMenuOpen){closeMegaMenu();return;}
 closeMegaMenu();buildMegaMenu();delete megaMenu.dataset.category;
 megaMenu.classList.remove('category-mega-menu');megaMenu.classList.remove('hidden');
 allToolsButton.setAttribute('aria-expanded','true');setActiveNav(allToolsButton);
};
const categoryButtons=[...document.querySelectorAll('.nav-item[data-category]')];
const categoryMenuGroups={
 organise:{title:'ORGANIZE PDF',columns:[
  {title:'ORGANIZE PAGES',items:[['merge','Merge PDF'],['split','Split PDF'],['extract','Extract pages'],['delete','Delete pages'],['reorder','Reorder pages'],['rotate','Rotate pages'],['duplicate','Duplicate pages']]},
  {title:'OPTIMIZE PDF',items:[['compress','Compress PDF']]}
 ]},
 convert:{title:'CONVERT PDF',columns:[
  {title:'CONVERT TO PDF',items:[['imagepdf','JPG to PDF'],['pngpdf','PNG to PDF'],['wordpdf','WORD to PDF'],['excelpdf','EXCEL to PDF'],['powerpointpdf','POWERPOINT to PDF']]},
  {title:'CONVERT FROM PDF',items:[['jpg','PDF to JPG'],['png','PDF to PNG'],['docx','PDF to WORD'],['xlsx','PDF to EXCEL'],['pptx','PDF to POWERPOINT'],['text','PDF to TEXT']]}
 ]},
 protect:{title:'PROTECT PDF',columns:[
  {title:'PDF SECURITY',items:[['protect','Password protect PDF'],['unlock','Unlock PDF']]}
 ]},
 edit:{title:'EDIT PDF',columns:[
  {title:'EDIT PAGES',items:[['rotatepdf','Rotate PDF'],['crop','Crop PDF'],['annotate','Basic annotation']]},
  {title:'ADD CONTENT',items:[['addtext','Add text'],['pagenum','Add page numbers'],['watermark','Add watermark'],['header','Header & footer'],['insertimage','Insert image']]}
 ]}
};
function categoryIconColor(tool){
 return tool.cat==='organise'?'icon-coral':tool.cat==='protect'?'icon-green':tool.cat==='edit'?'icon-violet':
  (tool.id==='wordpdf'||tool.id==='docx'?'icon-word':tool.id==='excelpdf'||tool.id==='xlsx'?'icon-excel':'icon-yellow');
}
function addMenuTool(parent,id,label){
 const tool=tools.find(t=>t.id===id);if(!tool)return;
 const btn=document.createElement('button');btn.className='mega-tool';
 btn.innerHTML=`<span class="mega-icon ${categoryIconColor(tool)}">${toolIconSvg(id)}</span><span>${label}</span>`;
 btn.addEventListener('click',()=>openTool(id));parent.appendChild(btn);
}
function buildCategoryMenu(category){
 const config=categoryMenuGroups[category];if(!config)return;
 megaInner.innerHTML='';
 megaMenu.classList.add('category-mega-menu');
 config.columns.forEach(col=>{
  const section=document.createElement('section');section.className='mega-column';
  const title=document.createElement('h3');title.textContent=col.title;section.appendChild(title);
  col.items.forEach(([id,label])=>addMenuTool(section,id,label));
  megaInner.appendChild(section);
 });
}
function closeMegaMenu(){
 megaMenu.classList.add('hidden');megaMenu.classList.remove('category-mega-menu');
 allToolsButton.setAttribute('aria-expanded','false');
 categoryButtons.forEach(b=>b.setAttribute('aria-expanded','false'));
}
megaMenu.addEventListener('click',e=>e.stopPropagation());
document.addEventListener('click',e=>{
 if(!megaMenu.contains(e.target)&&!allToolsButton.contains(e.target)&&!categoryButtons.some(b=>b.contains(e.target)))closeMegaMenu();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMegaMenu();});
categoryButtons.forEach(b=>b.addEventListener('click',e=>{
 e.preventDefault();e.stopPropagation();
 const category=b.dataset.category;
 const isSameOpen=!megaMenu.classList.contains('hidden')&&megaMenu.dataset.category===category;
 closeMegaMenu();
 if(!isSameOpen){
  buildCategoryMenu(category);megaMenu.dataset.category=category;
  megaMenu.classList.remove('hidden');b.setAttribute('aria-expanded','true');setActiveNav(b);
 }
}));
document.querySelectorAll('[data-tool-shortcut]').forEach(b=>b.addEventListener('click',()=>openTool(b.dataset.toolShortcut)));
$('backHome').onclick=closeTool;
const brandLink=document.querySelector('.brand');
if(brandLink)brandLink.addEventListener('click',e=>{e.preventDefault();if(active)closeTool();else{renderSections($('toolSearch').value,'');$('dashboardView').classList.remove('hidden');$('workspace').classList.add('hidden');window.scrollTo({top:0,behavior:'smooth'});}});
window.addEventListener('popstate',()=>{if(active)closeTool();});
$('browseBtn').onclick=()=> $('fileInput').click();$('fileInput').onchange=e=>onFiles(e.target.files);$('runBtn').onclick=run;$('resetBtn').onclick=clearFiles;
// Keyboard shortcut: press Enter anywhere in the workspace to process the selected file(s).
// Do not intercept Enter while the user is editing a field, using a control, or in a dialog.
document.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.defaultPrevented||!active||!files.length||$('workspace').classList.contains('hidden')||$('runBtn').disabled)return;
 const target=e.target;
 if(target&&((target.closest&&target.closest('input,textarea,select,button,a,[contenteditable="true"],[role="dialog"]'))||target.isContentEditable))return;
 e.preventDefault();run();
});
const dz=$('dropzone');dz.addEventListener('dragover',e=>{e.preventDefault();dz.classList.add('dragover')});dz.addEventListener('dragleave',()=>dz.classList.remove('dragover'));dz.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('dragover');onFiles(e.dataTransfer.files)});dz.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('fileInput').click();}});
renderSections();
})();