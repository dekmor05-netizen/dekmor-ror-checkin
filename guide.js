'use strict'
// Local event hooks only. No analytics service or storage is activated here.
function eventFor(action, element) {
  const event={event:action, page_id:document.body.dataset.page}
  const venue=element.closest('[data-venue]')
  if(venue) event.venue_id=venue.dataset.venue
  if(element.dataset.area) event.area_id=element.dataset.area
  window.dataLayer=window.dataLayer||[]
  window.dataLayer.push(event)
}
let timer
function notify(text) {
  const notice=document.getElementById('notice')
  notice.textContent=text
  clearTimeout(timer)
  timer=setTimeout(()=>{notice.textContent=''},3000)
}
document.querySelectorAll('[data-copy]').forEach(button=>{
  button.hidden=false
  button.addEventListener('click',async()=>{
    const url=new URL(button.dataset.copy,document.querySelector('link[rel="canonical"]').href).href
    try {
      await navigator.clipboard.writeText(url)
      notify('คัดลอกลิงก์แล้ว ส่งให้เพื่อนได้เลย')
      eventFor('copy_link',button)
    } catch {
      window.prompt('คัดลอกลิงก์นี้เพื่อส่งให้เพื่อน',url)
    }
  })
})
document.addEventListener('click',e=>{
  const target=e.target.closest('[data-event]')
  if(target) eventFor(target.dataset.event,target)
})

// Keep previously saved CMS entries on this device separate from public results.
function localEntries(){
  let data
  try {data=JSON.parse(localStorage.getItem('dekmor_rorcheckin_cms_v1'))}catch{return}
  if(!data)return
  const add=(parent,tag,value)=>{
    const el=document.createElement(tag)
    el.textContent=value
    parent.append(el)
    return el
  }
  function localLink(parent,url,title){
    if(!/^https?:\/\//i.test(url))return
    const a=add(parent,'a',title)
    a.href=url
    a.rel='noopener noreferrer'
    a.target='_blank'
  }
  function localPhoto(parent,src){
    if(!/^(https?:\/\/|data:image\/(jpeg|webp|png|gif);base64,)/i.test(src))return
    const img=add(parent,'img','')
    img.src=src
    img.alt='ภาพประกอบจากข้อมูลในเครื่อง'
    img.loading='lazy'
    img.style.maxWidth='100%'
  }
  for(const s of Array.isArray(data.shops)?data.shops:[]){
    if(!s?.name || ['jes-msk','indy-pub','mood','hub','mahaniyom'].includes(s.id)||['jess-mahasarakham','indy-pub-jongjaroen','mood-bar-live-house','hub-happiness-under-beats','mahaniyom-mahasarakham'].includes(s.slug))continue
    const entry=add(document.getElementById('matches'),'article','')
    entry.className='venue'
    entry.id='review/'+(s.slug||s.id)
    Object.assign(entry.dataset,{search:[s.name,s.zone,s.summary,s.style,s.promo].join(' '),zone:s.zone||'',style:s.style||'',cost:s.priceLevel||''})
    add(entry,'small','บันทึกในเครื่อง · '+(s.zone||''))
    add(entry,'h3',s.name)
    add(entry,'p',[s.openHours,s.style,s.priceLevel,s.summary,s.promo].filter(Boolean).join(' · '))
    const details=add(entry,'details','')
    add(details,'summary','ดูข้อมูลร้าน')
    add(details,'p',[s.reviewContent,s.parking,s.bookingContact].filter(Boolean).join('\n')).className='review'
    for(const src of Array.isArray(s.images)?s.images:[]) localPhoto(details,src)
    localLink(details,s.mapsUrl,'เปิดแผนที่ ↗ ')
    localLink(details,s.facebookUrl,'Facebook ↗')
  }
  for(const a of Array.isArray(data.articles)?data.articles:[]){
    if(!a?.title)continue
    const item=add(document.getElementById('local-articles'),'details','')
    add(item,'summary',a.title+' · บันทึกในเครื่อง')
    localPhoto(item,a.coverImage)
    add(item,'p',[a.eventDate,a.summary,a.content].filter(Boolean).join('\n')).className='review'
  }
}
function search(form) {
  localEntries()
  const q=form.querySelector('input')
  const results=Array.from(document.querySelectorAll('#matches article'))
  const normalize=t=>t.toLowerCase().replace(/[’'\s.]/g,'')
  function filter(){
    let count=0
    const {zone,kind,cost}=form.elements
    const terms=q.value.trim().split(/\s+/).map(normalize)
    for(const item of results){
      const d=item.dataset
      const matchesZone=!zone.value||d.zone===zone.value||(zone.value==='มมส ใหม่'&&['ท่าขอนยาง','ขามเรียง'].includes(d.zone))
      item.hidden=!(matchesZone && (!kind.value||d.style.includes(kind.value)) &&
        (!cost.value||d.cost===cost.value) && terms.every(t=>normalize(d.search).includes(t)))
      if(!item.hidden)count++
    }
    document.getElementById('count').textContent=`พบ ${count} แห่ง`
    document.getElementById('empty').hidden=count!==0
  }
  if(results.some(item=>!item.dataset.venue)){
    form.elements.kind.add(new Option('บาร์ลับ','บาร์ลับ'))
    for(const tier of ['฿','฿฿','฿฿฿']) form.elements.cost.add(new Option('ในเครื่อง '+tier,tier))
  }
  const hero=document.getElementById('hero-search')
  const mainQuery=hero?.querySelector('input')||q
  if(hero)hero.hidden=false
  hero?.addEventListener('submit',e=>{
    e.preventDefault()
    form.reset()
    q.value=mainQuery.value.trim()
    filter()
    mainQuery.blur()
    eventFor('filter_use',hero)
    const target=document.getElementById('explore')
    target.tabIndex=-1
    target.focus({preventScroll:true})
    target.scrollIntoView()
  })
  form.hidden=false
  form.addEventListener('input',()=>{mainQuery.value=q.value;filter()})
  form.addEventListener('change',()=>eventFor('filter_use',form))
  form.addEventListener('reset',()=>requestAnimationFrame(()=>{mainQuery.value=q.value;filter()}))
  form.addEventListener('submit',e=>{e.preventDefault();filter();q.blur()})
  function followHash(){
    if(['#review/jess-mahasarakham','#review/jes-msk'].includes(location.hash)){
      location.replace('jess-mahasarakham.html')
    } else if(['#review/indy-pub','#review/indy-pub-jongjaroen'].includes(location.hash)){
      location.replace('indy-pub-jongjaroen.html')
    } else if(['#review/mood','#review/mood-bar-live-house'].includes(location.hash)){
      location.replace('mood-bar-live-house.html')
    } else if(['#review/hub','#review/hub-happiness-under-beats'].includes(location.hash)){
      location.replace('hub-happiness-under-beats.html')
    } else if(['#review/mahaniyom','#review/mahaniyom-mahasarakham'].includes(location.hash)){
      location.replace('mahaniyom-mahasarakham.html')
    } else if(location.hash.startsWith('#review/')){
      const el=document.getElementById(location.hash.slice(1))
      if(el){el.querySelector('details').open=true;el.scrollIntoView()}
    }
  }
  window.addEventListener('hashchange',followHash)
  filter()
  followHash()
}
const form=document.getElementById('search')
if(form)search(form)


const mobileMenu=document.querySelector('.mobile')
if(mobileMenu){
  document.addEventListener('click',e=>{
    if(!mobileMenu.contains(e.target)||e.target.closest('a'))mobileMenu.open=false
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&mobileMenu.open){
      mobileMenu.open=false
      mobileMenu.querySelector('summary').focus()
    }
  })
}
