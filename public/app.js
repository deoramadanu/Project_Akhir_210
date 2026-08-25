let token = localStorage.getItem('weatherhub_jwt') || '';
const out = id => document.getElementById(id);
async function api(url, options={}) {
  options.headers = {'Content-Type':'application/json', ...(options.headers||{})};
  if(token) options.headers.Authorization = `Bearer ${token}`;
  const r = await fetch(url, options); const data = await r.json();
  if(!r.ok) throw new Error(data.error || 'Request failed'); return data;
}
async function register(){try{const data=await api('/api/auth/register',{method:'POST',body:JSON.stringify({name:out('name').value,email:out('email').value,password:out('password').value})}); token=data.token;localStorage.setItem('weatherhub_jwt',token);out('authOut').textContent=JSON.stringify(data,null,2)}catch(e){out('authOut').textContent=e.message}}
async function login(){try{const data=await api('/api/auth/login',{method:'POST',body:JSON.stringify({email:out('email').value,password:out('password').value})}); token=data.token;localStorage.setItem('weatherhub_jwt',token);out('authOut').textContent=JSON.stringify(data,null,2)}catch(e){out('authOut').textContent=e.message}}
async function createKey(){try{const data=await api('/api/keys',{method:'POST',body:JSON.stringify({name:out('keyName').value})});out('keyOut').textContent=JSON.stringify(data,null,2)}catch(e){out('keyOut').textContent=e.message}}
function logout(){token='';localStorage.removeItem('weatherhub_jwt');out('authOut').textContent='Logged out.'}
