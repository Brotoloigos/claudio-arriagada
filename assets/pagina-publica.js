(function(){
  function grupo(sel,uno){var A=[].slice.call(document.querySelectorAll(sel+'>article'));
    function abre(a,v){a.classList.toggle('on',v);a.querySelector('button').setAttribute('aria-expanded',v);}
    A.forEach(function(a){a.querySelector('button').addEventListener('click',function(){
      var ya=a.classList.contains('on'),y=a.getBoundingClientRect().top;
      if(ya&&!uno&&innerWidth<=900){abre(a,false);return;}
      A.forEach(function(b){abre(b,b===a)});
      if(!uno&&innerWidth<=900) scrollBy({top:a.getBoundingClientRect().top-y,behavior:'instant'});
    });});
    return function(q){A.forEach(function(b){abre(b,b.classList.contains(q))});};
  }
  var mes=new Date().getMonth();
  grupo('.tem',true)(mes===11||mes<2?'verano':mes<5?'otono':mes<8?'invierno':'primavera');
  var est=[].slice.call(document.querySelectorAll('.tem>article')),ya=est.findIndex(function(a){return a.classList.contains('on')});est.forEach(function(a,i){a.style.setProperty('--o',(i-ya+4)%4)});
  grupo('.vis',false);

  var d=document.getElementById('vd'),f=d.querySelector('.vf'),t=document.getElementById('vdt');
  function incrustar(u){
    var m=u.match(/drive\.google\.com\/file\/d\/([\w-]+)/); if(m) return 'https://drive.google.com/file/d/'+m[1]+'/preview';
    m=u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]+)/); if(m) return 'https://www.youtube-nocookie.com/embed/'+m[1]+'?autoplay=1';
    m=u.match(/\/media\/[^/]+\.(?:mp4|webm)$/); if(m) return m[0];
    return null;
  }
  document.querySelectorAll('[data-video]').forEach(function(a){a.addEventListener('click',function(e){
    var s=incrustar(a.href); if(!s||!d.showModal||e.ctrlKey||e.metaKey) return;
    e.preventDefault(); t.textContent=a.dataset.video;
    var propio=/^\/media\//.test(s),i=document.createElement(propio?'video':'iframe'); i.src=s;
    if(propio){i.controls=true;i.autoplay=true;i.playsInline=true;}else{i.title=a.dataset.video;i.allow='autoplay; fullscreen';i.allowFullscreen=true;}
    f.replaceChildren(i); d.showModal();
  });});
  document.getElementById('vx').addEventListener('click',function(){d.close()});
  d.addEventListener('click',function(e){if(e.target===d)d.close()});
  d.addEventListener('close',function(){f.replaceChildren()});

  var mb=document.querySelector('.mb'),mn=document.getElementById('menu');
  function menu(a){mn.classList.toggle('open',a);mb.setAttribute('aria-expanded',a);}
  mb.addEventListener('click',function(){menu(mb.getAttribute('aria-expanded')!=='true')});
  mn.addEventListener('click',function(e){if(e.target.closest('a'))menu(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&mn.classList.contains('open')){menu(false);mb.focus()}});
  document.addEventListener('click',function(e){if(!e.target.closest('nav'))menu(false)});

  var q=document.getElementById('f'),sv=document.getElementById('s');
  document.querySelectorAll('[data-servicio]').forEach(function(a){a.addEventListener('click',function(){sv.value=a.dataset.servicio;if(sv.selectedIndex<0)sv.selectedIndex=0;});});
  var ws=document.querySelector('.wsp');
  if('IntersectionObserver' in window){var ve=new Set();var io=new IntersectionObserver(function(es){es.forEach(function(x){x.isIntersecting?ve.add(x.target):ve.delete(x.target)});ws.hidden=ve.size>0;});io.observe(document.getElementById('inicio'));io.observe(document.getElementById('contacto'));}
  /* En Android se llama a la app directamente: asi abre aunque el telefono tenga desactivado "abrir enlaces compatibles". Sin WhatsApp instalado, cae en wa.me */
  function abreWa(u){
    if(!/Android/i.test(navigator.userAgent)) return false;
    var x=new URL(u),t=x.searchParams.get('text');
    location.href='intent://send?phone='+x.pathname.slice(1)+(t?'&text='+encodeURIComponent(t):'')+'#Intent;scheme=whatsapp;S.browser_fallback_url='+encodeURIComponent(u)+';end';
    return true;
  }
  document.querySelectorAll('a[href^="https://wa.me/"]').forEach(function(a){a.addEventListener('click',function(e){if(abreWa(a.href))e.preventDefault()})});
  q.addEventListener('submit',function(e){
    e.preventDefault();
    var txt='Hola Claudio, te escribo desde tu sitio web.\n';
    new FormData(q).forEach(function(v,k){v=String(v).trim(); if(v) txt+='\n'+k+': '+v;});
    if(e.submitter&&e.submitter.value==='correo') location.href='mailto:'+q.dataset.correo+'?subject='+encodeURIComponent('Consulta desde el sitio web')+'&body='+encodeURIComponent(txt);
    else{var u='https://wa.me/'+q.dataset.wa+'?text='+encodeURIComponent(txt); if(!abreWa(u)) window.open(u,'_blank','noopener');}
  });
})();
