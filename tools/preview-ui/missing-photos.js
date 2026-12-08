// Two later catalog additions have no original photograph. Never invent one.
const missing = new Set(['/media/owned/straight-trousers.svg','/media/owned/weekend-tote.svg']);
function restoreEmptyStates() {
  for (const img of document.images) {
    if (!missing.has(new URL(img.src, location.href).pathname)) continue;
    const placeholder=document.createElement('span');
    placeholder.className='photo-unavailable';
    placeholder.setAttribute('role','img');
    placeholder.setAttribute('aria-label','Chưa có ảnh: '+(img.alt||'Sản phẩm'));
    placeholder.dataset.originalPhotoMissing='true';
    placeholder.textContent='Chưa có ảnh';
    img.replaceWith(placeholder);
  }
}
new MutationObserver(restoreEmptyStates).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
restoreEmptyStates();
