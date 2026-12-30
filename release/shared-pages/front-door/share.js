const share=document.getElementById('share');
if(share)share.addEventListener('click',async()=>{
 const fallback=document.getElementById('share-fallback'),input=document.getElementById('share-link'),status=document.getElementById('share-status');
 if(navigator.share)try{await navigator.share({title:'The Charter of Coherence',url:input.value});return;}catch(e){if(e.name==='AbortError')return;}
 fallback.hidden=false;input.focus();input.select();status.textContent='Select and copy the Charter link.';
});
