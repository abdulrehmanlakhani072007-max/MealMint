const form=document.querySelector('#access')
const admin=form.dataset.role==='admin'
const signup=location.pathname==='/signup'
if(signup){
 form.querySelector('h2').textContent='Create your kitchen'
 form.password.minLength=12
 form.password.placeholder='At least 12 characters'
 form.password.autocomplete='new-password'
 form.querySelector('button').textContent='Create account'
 form.querySelector('a').href='/login'
 form.querySelector('a').textContent='Already registered? Sign in'
}
form.onsubmit=async event=>{
 event.preventDefault()
 const button=form.querySelector('button')
 const message=form.querySelector('output')
 button.disabled=true
 try{
  const result=await fetch(admin?'/admin/login':signup?'/signup':'/login',{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))
  })
  if(result.ok)return location.replace(admin?(location.pathname==='/server'?'/server':'/admin'):'/')
  message.textContent=result.status===429?'Too many attempts. Try again in 15 minutes.':signup?'Choose another username and a password of 12 or more characters.':admin?'Check your passphrase and use a fresh authenticator code.':'Check your username and password.'
 }catch{message.textContent='Unable to connect. Try again.'}
 finally{button.disabled=false}
}
