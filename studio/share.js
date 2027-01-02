// A Pin goes to the specific room or plan, even from a multi-room collection.
(() => {
  const page = document.querySelector('link[rel="canonical"]').href;
  const title = document.querySelector('h1').textContent;
  function addPin(img, container, anchor='') {
    if(!img || !container)return;
    const url = new URL(page);
    url.searchParams.set('utm_source','pinterest');
    url.searchParams.set('utm_medium','social');
    url.searchParams.set('utm_campaign',anchor?'interiors':'adu');
    if(anchor)url.searchParams.set('utm_content',anchor);
    url.hash=anchor;
    img.dataset.pinUrl=url.href;
    const a=document.createElement('a');
    a.href='https://www.pinterest.com/pin/create/button/?'+new URLSearchParams({
      url:url.href,media:img.src,description:title+'. '+img.alt+' · Concept image with affiliate links.'
    });
    a.className='pin-room';a.dataset.aduEvent='save_click';a.target='_blank';a.rel='noopener';a.textContent='Save to Pinterest';container.append(a);
  }
  function fold(section,heading,label) {
    if(!section||!heading)return;
    const group=document.createElement('details'),summary=document.createElement('summary');
    group.className='optional-group';summary.textContent=label||heading.textContent;
    heading.remove();group.append(summary,...section.childNodes);section.append(group);
    if(section.id && location.hash==='#'+section.id)group.open=true;
  }
  addPin(document.querySelector('.heroimg'),document.querySelector('.herotxt .cta'));
  for(const id of ['top5','small','ideas']){
    const section=document.getElementById(id);
    if(section)fold(section,section.querySelector('h2'),id==='top5'?'Five pieces to start with':id==='small'?'Small finishing pieces':'More ideas by category');
    // The five starter pieces stay open so some shopping links show without a tap.
    if(section&&id==='top5')section.querySelector('details').open=true;
  }
  for(const block of document.querySelectorAll('.idea-block')){
    const list=block.querySelector('.inpic');
    if(list) {
      list.open=false;
      const n=list.querySelectorAll('tbody tr').length;
      list.querySelector('summary').textContent='View '+n+' pieces';
      block.querySelector('.shoplook')?.remove();
    }
    const pin=block.querySelector('.pinsave');
    if(pin){
      const link=new URL(pin.href),dest=new URL(page);
      dest.searchParams.set('utm_source','pinterest');
      dest.searchParams.set('utm_medium','social');
      dest.searchParams.set('utm_campaign','interiors');
      dest.searchParams.set('utm_content',block.id);
      dest.hash=block.id;
      link.searchParams.set('url',dest.href);pin.href=link.href;
      block.querySelector('img').dataset.pinUrl=dest.href;
      block.querySelector('figcaption')?.append(pin);
      block.querySelector('.lookcta')?.remove();
    }
  }
  document.querySelectorAll('.sgroup').forEach(g=>fold(g,g.querySelector('h3')));
  function reveal(){
    const el=document.getElementById(location.hash.slice(1));
    if(!el)return;
    const list=el.closest('details')||el.querySelector(':scope > .optional-group');
    if(list)list.open=true;
    el.scrollIntoView({block:'start'}) // folding moved the page after the browser had jumped to the link
  }
  addEventListener('hashchange',reveal);reveal();
  document.addEventListener('click',e=>{
    const target=e.target.closest('a[href="#top5"]');
    if(target){const group=document.querySelector('#top5 details');if(group)group.open=true}
  });
})();
