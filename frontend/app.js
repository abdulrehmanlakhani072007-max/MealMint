const $=s=>document.querySelector(s)
const pages=['Home','Pantry','Recipes','Meal plan','Groceries','Cart']
let d,page=0,timer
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
function go(i){$('dialog').close();page=i;query='';category='All';draw();window.scrollTo(0,0)}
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
function cart(){
 return '<h1>Shopping cart</h1><p>Estimated prices in PKR. Marking items as purchased updates your pantry. No order is placed.</p><article>'+ (d.cart.length?d.cart.map(({name:n,quantity:q},i)=>{
 const step=unit(n)==='g'||unit(n)==='ml'?25:1
 return `<div class="row"><div><b>${n}</b><br><small>${rate(n)}</small></div><div><button onclick="change(${i},${Math.max(1,q-step)})">−</button> <input type="number" min="1" aria-label="${n}" value="${q}" onchange="change(${i},+this.value)"> ${unit(n)} <button onclick="change(${i},${q+step})">+</button></div><b>${money(cost(d.cart[i]))}</b><button onclick="change(${i},0)">Remove</button></div>`
 }).join('')+`<h2>Estimated total · ${money(total())}</h2><button class="dark" onclick="sync({action:'buy'},'Purchased items moved to pantry')">Mark as purchased</button>`:'Your cart is empty. <button onclick="go(2)">Explore recipes</button>')+'</article>'
}
function change(i,quantity){sync({action:'cart',name:d.cart[i].name,quantity})}
function draw(){
 $('nav').innerHTML=pages.map((s,i)=>`<button class="${page===i?'active':''}" onclick="go(${i})">${s}${i===5?' ('+d.cart.length+')':''}</button>`).join('')
 const ready=d.ranked.filter(r=>r.match===r.count).length
 $('main').innerHTML=[
 ()=>`<div class="hero"><div><small>YOUR KITCHEN  /  OVERVIEW</small><h1>What’s cooking?</h1><p>You can make ${ready} recipe${ready===1?"":"s"} with what you have.</p><button onclick="go(1)">＋ Add ingredients</button> <button class="outline" onclick="go(3)">Plan my week →</button></div><div class="art">${photo(d.ranked.find(r=>r.photo===0))}</div></div>
 <section class="stats">${[[1,'Pantry items',d.pantry.length],[3,'Meals planned',d.plan.length+' / 21'],[4,'Grocery needs',Object.keys(d.list).length]].map(([i,t,v])=>`<button onclick="go(${i})"><em>↗</em>${t}<b>${v}</b></button>`).join('')}</section><div class="row"><h2>Best matches</h2><button onclick="go(2)">All recipes →</button></div><div class="top">${cards(3)}</div>`,
 pantry,recipes,planner,
 ()=>'<h1>Grocery list</h1><p>Weekly meal requirements minus pantry stock. Cart items count as stock only after purchase. Review your cart after changing the plan.</p><article>'+(d.plan.length?gaps(d.list):'<button onclick="go(3)">Plan your first meal →</button>')+'</article>',cart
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
 $('#newRate').hidden=true
 $('#newRate').required=false
}
function pantry(){
 return `<h1>My pantry</h1><p>Choose an ingredient from the catalogue. Use kg and L for bulk quantities, g and ml for smaller amounts.</p>
 <form onsubmit="saveStock(event)"><input required list="foods" id="food" placeholder="Ingredient" maxlength="39" pattern="[a-zA-Z][a-zA-Z0-9 ]{0,38}" oninput="chooseUnit()"><datalist id="foods">${Object.keys(d.catalog).map(n=>'<option>'+n+'</option>').join('')}</datalist><input id="qty" type="number" step="any" placeholder="Quantity" min="0.001" required><select id="measure" aria-label="Unit"></select><input id="newRate" type="number" min=".01" step=".01" placeholder="PKR rate" title="Price per kg, L, piece or slice" required><button class="dark">＋ Add stock</button></form>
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

