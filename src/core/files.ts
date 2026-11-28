// Salvar arquivos: download no site, capacidade "downloads" no Claude.
import { pad, today } from './utils';
import { IN_CLAUDE } from '../data/config';

export function siteSave(name,data){const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
export async function saveFile(name,data){if(!IN_CLAUDE){siteSave(name,data);return'saved'}const d=await window.claude.use('downloads');if(!d)throw{code:'unavailable'};await d.save({filename:name,data});return'saved'}
export const stamp=()=>{const d=new Date();return today()+'-'+pad(d.getHours())+pad(d.getMinutes())};
