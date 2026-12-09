// Two later catalog additions have no original photograph. Never invent one.
const missing = path => /^\/media\/owned\/[a-z0-9-]+\.svg$/.test(path);
function restoreEmptyStates() {
  for (const img of document.images) {
    if (!missing(new URL(img.src, location.href).pathname)) continue;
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
