const form=document.querySelector('#access')
const admin=form.dataset.role==='admin'
const signup=location.pathname==='/signup'
if(signup){
 form.querySelector('h2').textContent='Create your kitchen'
 form.elements.username.type='email'
 document.querySelector('#legacy-login-hint')?.remove()
 form.password.minLength=6
 form.password.placeholder='At least 6 characters'
 form.password.autocomplete='new-password'
 form.querySelector('button').textContent='Create account'
 form.querySelector('a').href='/login'
 form.querySelector('a').textContent='Already registered? Sign in'
}
const reset=!admin && !signup && location.hash==='#reset'
if(reset){
 form.querySelector('h2').textContent='Reset your password'
 form.password.parentElement.firstChild.textContent='New password'
 form.password.minLength=6
 form.password.placeholder='At least 6 characters'
 form.password.autocomplete='new-password'
 form.password.parentElement.insertAdjacentHTML('beforebegin','<label>Single-use recovery code<input type="password" autocomplete="off" name="recovery" maxlength="80" required></label>')
 form.querySelector('button').textContent='Reset password'
 form.querySelector('a').href='/login'
 form.querySelector('a').textContent='Back to sign in'
 form.querySelector('h2').insertAdjacentHTML('afterend','<small>Use the code saved from Home. Without a code, use an existing signed-in device and your current password to set one up.</small>')
}else if(!admin && !signup){
 form.insertAdjacentHTML('beforeend','<a href="/login#reset">Forgot password?</a>')
}
if(!admin)window.addEventListener('hashchange',()=>location.reload())
if(location.search==='?reset=done')form.querySelector('output').textContent='Password updated. Sign in and create a new recovery code.'
const chefLink=!admin && location.hash==='#ai-chef'
if(chefLink)form.querySelector('a').hash='ai-chef'
form.onsubmit=async event=>{
 event.preventDefault()
 const button=form.querySelector('button')
 const message=form.querySelector('output')
 button.disabled=true
 try{
  const result=await fetch(reset?'/reset':admin?'/admin/login':signup?'/signup':'/login',{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))
  })
  if(result.ok && reset)return location.replace("/login?reset=done")
  if(result.ok)return location.replace(admin?(location.pathname==='/server'?'/server':'/admin'):(chefLink?'/#ai-chef':'/'))
  message.textContent=result.status===429?'Too many attempts. Try again in 15 minutes.':reset?'Check your email or username, recovery code and new password.':signup?'Use an available email and a password of at least 6 characters.':admin?'Check your passphrase and use a fresh authenticator code.':'Check your email or username and password.'
 }catch{message.textContent='Unable to connect. Try again.'}
 finally{button.disabled=false}
}
