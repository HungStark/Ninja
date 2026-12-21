import * as T from 'three';
import forms from '../assets/guardians/motion-forms.json' with {type:'json'};

function decode(str,Type){
 const bytes=Uint8Array.from(atob(str),x=>x.charCodeAt(0));
 return new Type(bytes.buffer);
}
export function shape(key){
 const {p,i,c}=forms[key],g=new T.BufferGeometry();
 const v=Float32Array.from(decode(p,Int16Array),x=>x/1024);
 if(key==='Pillar')for(let k=1;k<v.length;k+=3)v[k]-=.5;
 g.setAttribute('position',new T.BufferAttribute(v,3));
 g.setIndex(new T.BufferAttribute(decode(i,Uint16Array),1));
 g.setAttribute('color',new T.BufferAttribute(decode(c,Uint8Array),3,true));
 g.computeVertexNormals();
 return g;
}
export const spine=forms.TideSpine;
