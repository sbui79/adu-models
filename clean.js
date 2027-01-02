// Phone shop bar. No storage, no network, no tracking. The menu, search and Saved are in studio/app.js.
(function(){
  // phone shop bar steps aside while the same action is already on screen
  var s=document.querySelector('.stickyshop');
  if(s&&'IntersectionObserver' in window){var on=new Set(),io=new IntersectionObserver(function(es){es.forEach(function(e){e.isIntersecting?on.add(e.target):on.delete(e.target);});s.classList.toggle('away',on.size>0);});
    document.querySelectorAll('.hero .btn:not(.ghost),#top5,#furnish,#shop,#extras').forEach(function(n){io.observe(n);});}
})();
