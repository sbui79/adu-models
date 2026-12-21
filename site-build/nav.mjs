// One shared site menu. Plans, Quiz and Shop come first. Used by build_models.mjs / extras.mjs (generated pages)
// and by apply_nav.mjs (hand-edited pages: renovation ideas, about, contact, privacy, calculator).
// p = path prefix back to the site root ('' at the root, '../' one folder down). cur = key of the current page (adds aria-current).
export const MENU=[
  ['plans','Plans','#browse'],      // home page 12-model grid
  ['quiz','Quiz','quiz.html'],
  ['shop','Shop','guides/'],        // shopping lists by room
  ['compare','Compare','compare.html'],
  ['calc','Cost calculator','calculator/'],
  ['ideas','Layout ideas','ideas/'],
  ['reno','Renovation ideas','renovation-ideas/'],
];
const href=(p,k,h)=>k==='plans'?`${p||'./'}${h}`:`${p}${h}`;
export const menuLinks=(p,cur)=>MENU.map(([k,t,h])=>`<a href="${href(p,k,h)}"${k===cur?' aria-current="page"':''}>${t}</a>`).join('');
export const NAV=(p,cur)=>`<header class="bar"><a class="brand" href="${p||'./'}">ADU and Interior Designs</a><nav aria-label="Site">${menuLinks(p,cur)}</nav></header>`;
