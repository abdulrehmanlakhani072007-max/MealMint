const $=s=>document.querySelector(s)
const pages=['Home','Pantry','Recipes','Meal plan','Groceries','Cart','AI Chef']
let d,page=location.hash==='#ai-chef'?6:0,timer
window.addEventListener('hashchange',()=>{if(d && location.hash==='#ai-chef')go(6)})
const unit=n=>d.catalog[n]?.[0]||'pc'
const money=q=>'Rs '+Number(q.toFixed(2)).toLocaleString('en-PK')
const cost=x=>x.quantity*d.catalog[x.name][1]
const total=()=>d.cart.reduce((v,x)=>v+cost(x),0)
const amount=(n,q)=>q>=1000&&['g','ml'].includes(unit(n))?(q/1000)+' '+big(n):q+' '+unit(n)
function toast(t){
 clearTimeout(timer)
 $('aside').textContent=t
 $('aside').hidden=false
 timer=setTimeout(()=>$('aside').hidden=true,2400)
}
async function sync(body,msg){
 try{
  const res=await fetch('/api',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
  if(res.status===403){location.replace('/login');return}
  if(!res.ok)throw Error()
  d=await res.json()
  $('#account').textContent=d.username+' · Sign out'
  draw()
  if(msg)toast(msg)
  return true
 }catch{toast('Could not save or load. Check the server and input.')}
}
function go(i){history.replaceState(null,'',i===6?'#ai-chef':location.pathname);$('dialog').close();page=i;query='';category='All';draw();window.scrollTo(0,0)}
function gaps(obj,recipe=''){
 const items=Object.entries(obj)
 if(!items.length)return '<p>All ingredients available.</p>'
 return items.map(([n,q])=>{
  const have=d.cart.find(x=>x.name===n)?.quantity||0
  return `<div class="row"><div><b>${n}</b> · ${amount(n,q)}<br><small>${money(q*d.catalog[n][1])}</small></div><button ${have>=q?'disabled':''} onclick="add('${recipe}','${n}')">${have>=q?'In cart':'＋ Add to cart'}</button></div>`
 }).join('')+`<br><button class="dark" onclick="add('${recipe}')">Add all missing to cart</button> <button onclick="go(5)">View cart</button>`
}
async function add(recipe,name){
 if(await sync({action:'add',recipe,name},'Cart updated • duplicates skipped')&&recipe)details(d.ranked.findIndex(r=>r.name===recipe))
}
function modal(html){
 $('dialog').innerHTML='<button class="close" aria-label="Close" onclick="this.parentNode.close()">×</button>'+html
 if(!$('dialog').open)$('dialog').showModal()
}
function normal(s){return s.trim().toLowerCase().replace(/^./,c=>c.toUpperCase())}
function stock(name,quantity){
 if(quantity<1||!Number.isInteger(quantity))return toast('Use a positive whole number')
 sync({action:'stock',name,quantity},'Pantry saved')
}
function planner(){
 return '<h1>Weekly meal plan</h1><p>Each selection adds one batch to your grocery calculation. Changes save automatically.</p><article>'+['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((day,i)=>'<div class="row"><b>'+day+'</b>'+['Breakfast','Lunch','Dinner'].map((meal,j)=>{
 const slot=i+'-'+j
 const selected=d.plan.find(x=>x.slot===slot)?.recipe
 return `<label>${meal}<select onchange="sync({action:'plan',slot:'${slot}',recipe:this.value},'Plan saved')"><option value="">No meal</option>${d.ranked.map(r=>'<option '+(selected===r.name?'selected':'')+'>'+r.name+'</option>').join('')}</select></label>`
 }).join('')+'</div>').join('')+'</article><button class="dark" onclick="go(4)">View grocery list →</button>'
}
// A WhatsApp draft is not proof of delivery. Only the customer marks a purchase.
function orderLink(){
 const items=d.cart.map((item,i)=>(i+1)+'. '+item.name+' - '+amount(item.name,item.quantity)+' ('+money(cost(item))+')')
 const message=['MealMint grocery order',...items,'Estimated total: '+money(total()),'Please confirm availability, final price and delivery charges.'].join('\n')
 return 'https://wa.me/'+d.orderWhatsApp+'?text='+encodeURIComponent(message)
}
function orderHistory(){
 if(!d.orders?.length)return ''
 return '<article><h2>WhatsApp order history</h2><p>Latest 20 drafts. WhatsApp does not tell us whether you sent a message. Received means you marked the matching cart as purchased.</p>'+d.orders.map(o=>
  `<details><summary>#${o.id} · ${new Date(o.created*1000).toLocaleString()} · ${o.status} · ${money(o.items.reduce((a,x)=>a+x.cost,0))}</summary>${o.items.map(x=>`<div class="row"><span>${x.name} · ${x.quantity} ${x.unit}</span><b>${money(x.cost)}</b></div>`).join('')}</details>`).join('')+'</article>'
}
async function checkout(button){
 if(!d.orderWhatsApp){modal('<h2>WhatsApp checkout unavailable</h2><p>The shop has not configured a number. You can still use your cart and mark purchases.</p>');return}
 $('dialog').replaceChildren()
 button.disabled=true
 try{
  if(await sync({action:'draft'})){
   modal(`<h2>Review your draft</h2><p>${d.cart.map(x=>x.name+' '+amount(x.name,x.quantity)).join(' · ')}</p><h3>${money(total())} estimated</h3><p>Draft saved. Tap Send in WhatsApp to contact the seller.</p><a class="dark send" href="${orderLink()}" target="_blank" rel="noopener noreferrer">Open WhatsApp ↗</a>`)
  }
 }finally{button.disabled=false}
}
function recovery(){
 modal(`<h2>Account recovery</h2><p>Create a single-use code to reset a forgotten password. A new code replaces your previous one.</p><form id="secure"><label>Current password<input type="password" name="password" autocomplete="current-password" required maxlength="128"></label><button class="dark">Create recovery code</button></form><p id="secureResult" role="status"></p>`)
 $('#secure').onsubmit=async e=>{
  e.preventDefault()
  const f=e.target, out=$('#secureResult'), button=f.querySelector('button')
  button.disabled=true
  try{
   const res=await fetch('/api/recovery',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:f.password.value})})
   f.reset()
   if(!res.ok){out.textContent=res.status===429?'Please wait 15 minutes.':'Check your password and sign-in session.';return}
   const data=await res.json()
   f.remove()
   out.textContent='Save this code privately now. It is shown only once.'
   const code=document.createElement('code')
   code.textContent=data.code
   out.append(code)
   d.secured=true
   draw()
  }catch{out.textContent='Connection failed. Please try again.'}
  finally{button.disabled=false}
 }
}
function cart(){
 return '<h1>Shopping cart</h1><p>Prices are estimates in PKR. Confirm availability and delivery charges with the seller.</p><article>'+ (d.cart.length?d.cart.map(({name:n,quantity:q},i)=>{
 const step=unit(n)==='g'||unit(n)==='ml'?25:1
 return `<div class="row"><div><b>${n}</b><br><small>${rate(n)}</small></div><div><button onclick="change(${i},${Math.max(1,q-step)})">−</button> <input type="number" min="1" aria-label="${n}" value="${q}" onchange="change(${i},this.valueAsNumber>0?this.valueAsNumber:NaN)"> ${unit(n)} <button onclick="change(${i},${q+step})">+</button></div><b>${money(cost(d.cart[i]))}</b><button onclick="change(${i},0)">Remove</button></div>`
 }).join('')+`<h2>Estimated total · ${money(total())}</h2><div class="checkout"><button class="dark" onclick="checkout(this)">Order on WhatsApp</button><p>Save a draft, then send it in WhatsApp. Your pantry stays unchanged.</p></div><p>Already received your groceries? Move them to your pantry.</p><button onclick="sync({action:'buy'},'Purchased items moved to pantry')">Mark as purchased</button>`:'Your cart is empty. <button onclick="go(2)">Explore recipes</button>')+'</article>'+orderHistory()
}
function change(i,quantity){
 if(!Number.isInteger(quantity)||quantity<0||quantity>10000000){draw();return toast('Enter a whole quantity up to 10,000,000')}
 sync({action:'cart',name:d.cart[i].name,quantity})}
function draw(){
 $('nav').innerHTML=pages.map((s,i)=>`<button class="${page===i?'active':''}" onclick="go(${i})">${s}${i===5?' ('+d.cart.length+')':''}</button>`).join('')
 const ready=d.ranked.filter(r=>r.match===r.count).length
 $('main').innerHTML=[
 ()=>`<div class="hero"><div><small>YOUR KITCHEN  /  OVERVIEW</small><h1>What’s cooking?</h1><p>You can make ${ready} recipe${ready===1?"":"s"} with what you have.</p><button onclick="go(1)">＋ Add ingredients</button> <button class="outline" onclick="go(3)">Plan my week →</button></div><div class="art">${photo(d.ranked.find(r=>r.photo===0))}</div></div>
 <section class="stats">${[[1,'Pantry items',d.pantry.length],[3,'Meals planned',d.plan.length+' / 21'],[4,'Grocery needs',Object.keys(d.list).length]].map(([i,t,v])=>`<button onclick="go(${i})"><em>↗</em>${t}<b>${v}</b></button>`).join('')}</section><div class="row"><h2>Best matches</h2><button onclick="go(2)">All recipes →</button></div><div class="top">${cards(3)}</div><article><h3>Account recovery</h3><p>${d.secured?'A recovery code is active.':'Save a recovery code now in case you forget your password.'}</p><button onclick="recovery()">${d.secured?'Replace recovery code':'Set up recovery'}</button></article>`,
 pantry,recipes,planner,
 ()=>'<h1>Grocery list</h1><p>Weekly meal requirements minus pantry stock. Cart items count as stock only after purchase. Review your cart after changing the plan.</p><article>'+(d.plan.length?gaps(d.list):'<button onclick="go(3)">Plan your first meal →</button>')+'</article>',cart,chefPage
 ][page]()
 if(page===1)chooseUnit()
 if(page===2)$('.filters input').value=query
}
let category='All',query=''
const big=n=>({g:'kg',ml:'L'}[unit(n)]||unit(n))
const rate=n=>money(d.catalog[n][2])+' / '+big(n)
function photo(r){
 return `<img data-id="${r.photo}" alt="${r.name}" referrerpolicy="no-referrer" onerror="nextPhoto(this)" src="/photos/${r.photo}.jpg">`
}
function nextPhoto(img){
 const index=Number(img.dataset.attempt||0)
 const pair=d.photos[img.dataset.id][index]
 if(!pair){img.remove();return}
 img.dataset.attempt=index+1
 img.src=pair[1]
}
function cards(limit=20){
 const items=d.ranked.filter(r=>(category==='All'||category===r.category||category==='Ready'&&!Object.keys(r.gap).length)&&[r.name,...Object.keys(r.needs)].join(' ').toLowerCase().includes(query.toLowerCase()))
 return '<section>'+items.slice(0,limit).map(r=>`<button class="card" onclick="details(${d.ranked.indexOf(r)})"><div class="pic"><strong>${r.name}</strong>${photo(r)}<small>${r.time} min</small></div><div class="pad"><small>${r.category}</small><br><b>${r.name}</b><p>${r.match} of ${r.count} ingredients ready</p><span>${r.count===r.match?'Ready to cook':'Missing '+(r.count-r.match)}</span><em>↗</em></div></button>`).join('')+'</section>'+(items.length?'':'<p>No matching dishes. Try another ingredient or category.</p>')
}
function recipes(){
 return `<h1>Recipe collection</h1><p>20 dishes ranked by pantry match, then cooking time.</p><div class="filters"><input type="search" placeholder="Find a dish or ingredient" oninput="query=this.value;$('#results').innerHTML=cards()">${['All','Pakistani','Fast food','Ready'].map(c=>`<button onclick="category='${c}';this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b===this));$('#results').innerHTML=cards()" class="${category===c?'active':''}">${c}</button>`).join('')}</div><div id="results">${cards()}</div>`
}
function details(i){
 const r=d.ranked[i]
 modal(`<div class="pic">${photo(r)}</div><h2>${r.name}</h2><small>${r.category} · ${r.time} min · Serves 2 · ${money(Object.entries(r.needs).reduce((v,[n,q])=>v+q*d.catalog[n][1],0))} estimated</small><h3>Ingredients</h3>${Object.entries(r.needs).map(([n,q])=>n+' '+amount(n,q)).join(' · ')}<p>Water, spices, ginger and garlic are pantry basics.</p><h3>Method</h3><ol>${r.steps.split('. ').map(x=>'<li>'+x.replace(/\.$/,'')+'.</li>').join('')}</ol><h3>Missing from pantry</h3>${gaps(r.gap,r.name)}<hr><select id="slot">${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((day,k)=>['Breakfast','Lunch','Dinner'].map((meal,j)=>`<option value="${k}-${j}" ${d.plan.some(x=>x.slot===k+'-'+j)?'disabled':''}>${day} · ${meal}</option>`).join('')).join('')}</select> <button class="dark" ${d.plan.length===21?'disabled':''} onclick="schedule('${r.name}')">Add to plan</button> <button onclick="go(3)">Weekly plan</button>`)
}
async function schedule(recipe){
 if(await sync({action:'plan',slot:$('#slot').value,recipe},'Meal scheduled'))go(3)
}
function measures(u){
 return (u==='g'?['g','kg']:u==='ml'?['ml','L']:[u]).map(x=>'<option>'+x+'</option>').join('')
}
function chooseUnit(){
 const n=normal($('#food').value),known=d.catalog[n]
 $('#measure').innerHTML=known?measures(unit(n)):'<option>g</option><option>kg</option><option>ml</option><option>L</option><option>pc</option><option>slice</option>'
}
function pantry(){
 return `<h1>My pantry</h1><p>Choose an ingredient from the catalogue. Use kg and L for bulk quantities, g and ml for smaller amounts.</p>
 <form onsubmit="saveStock(event)"><input required list="foods" id="food" placeholder="Ingredient" maxlength="39" pattern="[a-zA-Z][a-zA-Z0-9 ]{0,38}" oninput="chooseUnit()"><datalist id="foods">${Object.keys(d.catalog).map(n=>'<option>'+n+'</option>').join('')}</datalist><input id="qty" type="number" step="any" placeholder="Quantity" min="0.001" required><select id="measure" aria-label="Unit"></select><button class="dark">＋ Add stock</button></form>
 <article>${d.pantry.map(({name:n,quantity:q})=>`<div class="row"><div><b>${n} · ${amount(n,q)}</b><br><small>${rate(n)}</small></div><div><input aria-label="${n} quantity" type="number" min="1" value="${q}"> ${unit(n)} <button onclick="stock('${n}',+this.previousElementSibling.value)">Save</button> <button aria-label="Delete ${n}" onclick="sync({action:'stock',name:'${n}',quantity:0},'Removed')">×</button></div></div>`).join('')||'Your pantry is empty.'}</article>`
}
function saveStock(e){
 e.preventDefault()
 const name=normal($('#food').value),u=$('#measure').value
 const quantity=+$('#qty').value*(['kg','L'].includes(u)?1000:1)
 if(quantity<1||Math.abs(quantity-Math.round(quantity))>0.00001)return toast('Use whole grams, ml or pieces')
 if(!d.catalog[name])return toast('Choose an ingredient from the catalogue')
 stock(name,Math.round(quantity)+(d.pantry.find(x=>x.name===name)?.quantity||0))
}
sync()


function chefPage(){
 return `<h1>AI Chef</h1><article><h2>Cook with what you have</h2>
 <p>Pick a goal to find recipes using your pantry. Check what is missing before you cook.</p>
 <select id="goal" aria-label="Meal goal"><option>Quick meal</option><option>Pakistani dinner</option><option>Use leftovers</option></select>
 <button class="dark" onclick="askChef('local')">Find my meals</button>
 ${d.cloud?'<p>Cloud generation sends your goal and up to 40 pantry items with quantities and units to Groq.</p><button onclick="askChef(\'cloud\')">Generate with Groq</button>':''}
 <p role="status" id="answer" style="white-space:pre-wrap"></p>
 <div id="picks"></div><button onclick="go(1)">Update pantry</button></article>`
}
async function askChef(mode){
 const output=$('#answer'), picks=$('#picks'), goal=$('#goal')
 const controls=Array.from(output.parentElement.querySelectorAll('button,select'))
 controls.forEach(x=>x.disabled=true)
 picks.replaceChildren()
 output.classList.add('loading')
 output.textContent=mode==='cloud'?'Creating your recipe…':'Checking your pantry…'
 try{
  const res=await fetch('/api/chef',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({goal:goal.value,mode})})
  if(res.status===403)return location.replace('/login')
  const data=await res.json()
  if(!res.ok){
   output.textContent=data.error||'Please try again.'
   if(mode==='cloud' && (res.status===429||res.status===503))output.textContent+=' Choose Find my meals for local suggestions.'
   return
  }
  if(data.answer){
   output.textContent=data.answer+'\n\nGenerated via Groq'
   if(!data.needs)return
   const gaps=Object.entries(data.needs).map(([n,q])=>[n,q-(d.pantry.find(x=>x.name===n)?.quantity||0)]).filter(([,q])=>q>0)
   const summary=document.createElement('p')
   summary.textContent=gaps.length?'Missing for two servings: '+gaps.map(([n,q])=>n+' '+amount(n,q)).join(' · '):'You have all listed ingredients.'
   picks.append(summary)
   if(gaps.length){
    const addButton=document.createElement('button')
    addButton.textContent='Add missing items to cart'
    addButton.className='dark'
    addButton.onclick=async()=>{
     addButton.disabled=true
     if(await sync({action:'chef_cart',needs:data.needs},'Cart updated'))go(5)
     else addButton.disabled=false
    }
    picks.append(addButton)
   }
   return
  }
  output.textContent=data.picks.length?'Top matches for '+goal.value+' · '+data.model:'No recipes for this goal.'
  for(const name of data.picks){
   const i=d.ranked.findIndex(r=>r.name===name)
   if(i<0)continue
   const r=d.ranked[i], b=document.createElement('button')
   b.textContent=name+' · '+r.time+' min · '+r.match+'/'+r.count+' ingredients ready →'
   b.onclick=()=>details(i)
   picks.append(b)
  }
 }catch{output.textContent='Connection unavailable. Try again.'}
 finally{output.classList.remove("loading");controls.forEach(x=>x.disabled=false)}
}
