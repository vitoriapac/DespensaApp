// Reduz e salva fotos tiradas ou escolhidas no aparelho.
import { photos, savePhotos } from '../data/store';
import { photoRemote } from '../data/sync';

export function setPhoto(id,file){return new Promise<void>((res,rej)=>{const img=new Image();img.onload=()=>{const m=520,sc=Math.min(1,m/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  const src=c.toDataURL('image/jpeg',.74);photos[id]=src;savePhotos();photoRemote(id,src);URL.revokeObjectURL(img.src);res()};img.onerror=rej;img.src=URL.createObjectURL(file)})}
