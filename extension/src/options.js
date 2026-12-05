const api=globalThis.browser||globalThis.chrome;
const list=document.querySelector('#pending');
async function refresh(){
 list.replaceChildren();
 try{
  const response=await api.runtime.sendMessage({kind:'chart-list'});if(response?.error)throw new Error(response.error);
  const {rows,issues=[]}=response;
  if(issues.length){const message=document.createElement('p');message.setAttribute('role','alert');message.textContent=`${issues.length} earlier Charts need migration review. Their original queue archive is preserved; do not clear extension storage before recovering it.`;list.append(message);for(const issue of issues){const detail=document.createElement('p');detail.textContent=issue.id+': '+issue.reason;list.append(detail);}}
  for(const row of rows){const article=document.createElement('article'),title=document.createElement('h2'),detail=document.createElement('p'),button=document.createElement('button');title.textContent=row.title||new URL(row.url).hostname;detail.textContent=row.error||'Waiting for Lumari to open.';button.textContent='Retry delivery';button.onclick=async()=>{await api.runtime.sendMessage({kind:'lumari-chart-retry',id:row.id});await refresh();};article.append(title,detail,button);list.append(article);}
  if(!rows.length&&!issues.length)list.textContent='No pending Charts.';
 }catch(error){const message=document.createElement('p');message.setAttribute('role','alert');message.textContent=error.message;list.append(message);}
}
void refresh();document.querySelector('#refresh').onclick=refresh;
