'use strict';
const nameInput=document.getElementById('name'), image=document.getElementById('jpeg'), save=document.getElementById('save');
function ready() {
  if (!/^[a-z0-9-]+$/.test(nameInput.value) || !image.value.startsWith('/9j/')) return;
  const binary=atob(image.value);
  const array=Uint8Array.from(binary,letter=>letter.charCodeAt(0));
  if (save.href) URL.revokeObjectURL(save.href);
  save.download='relay-'+nameInput.value+'.jpg';
  save.href=URL.createObjectURL(new Blob([array],{type:'image/jpeg'}));
  save.textContent='Download '+save.download+' ('+array.length+' bytes)';
}
image.addEventListener('input',ready);
nameInput.addEventListener('input',ready);
