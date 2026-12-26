import * as T from 'three';
let grain;
function texture(){
 if(grain)return grain;
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');
 let seed=812;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const image=ctx.createImageData(256,256);
 for(let i=0;i<image.data.length;i+=4){let v=120+Math.floor(rand()*16);image.data[i]=image.data[i+1]=image.data[i+2]=v;image.data[i+3]=255}
 ctx.putImageData(image,0,0);grain=new T.CanvasTexture(c);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(4,3);return grain;
}
// Broad overlapping changes in radius form one continuous surface.
export function addCoat(parent,config){
 const id=config.id,geo=new T.SphereGeometry(1,96,64),pos=geo.attributes.position;
 let dirs=[];
 const count=id==='mallow'?13:id==='bobo'?Math.max(16,Math.min(24,Number(config.fluffSpikes?.count)||20)):22;
 for(let i=0;i<count;i++){
 let y=1-2*(i+.5)/count,a=i*2.399963,r=Math.sqrt(1-y*y);
 let d=id==='bobo'
 ?new T.Vector3(Math.cos(i*Math.PI*2/count+(Number(config.fluffSpikes?.seed)||42)*.013),Math.sin(i*Math.PI*2/count+(Number(config.fluffSpikes?.seed)||42)*.013),-.08).normalize()
 :new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
 // Leave the face smooth and readable.
 if(d.z>.4)continue;
 dirs.push(d);
 }
 const base=new T.Color(config.body),blue=new T.Color('#C9D8F5'),lav=new T.Color('#DDD3F2'),warm=new T.Color('#EAD3B3'),colors=[];
 for(let i=0;i<pos.count;i++){
 let n=new T.Vector3(pos.getX(i),pos.getY(i),pos.getZ(i)).normalize(),bump=0;
 for(let d of dirs){let dist=Math.max(0,1-n.dot(d));let width=id==='mallow'?16:id==='bobo'?90:28;
 bump+=Math.exp(-dist*width)*(id==='mallow'?.13:id==='bobo'?.12*Math.max(.8,Math.min(1.4,Number(config.fluffSpikes?.lengthScale)||1)):.055);
 }
 let f=1+bump;pos.setXYZ(i,n.x*f*.47,n.y*f*.42,n.z*f*.40);
 let col=base.clone();
 if(id==='mallow'){col.lerp(blue,Math.max(0,-n.y)*.65);col.lerp(lav,Math.max(0,Math.sin(n.x*4+n.z*3)-.2)*.34)}
 else col.lerp(warm,Math.max(0,-n.y)*.20);
 colors.push(col.r,col.g,col.b);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 // Match the normals at the UV seam.
 const norm=geo.attributes.normal;
 for(let row=0;row<=64;row++){let a=row*97,b=a+96;let v=new T.Vector3().fromBufferAttribute(norm,a).add(new T.Vector3().fromBufferAttribute(norm,b)).normalize();norm.setXYZ(a,v.x,v.y,v.z);norm.setXYZ(b,v.x,v.y,v.z)}
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0,bumpMap:texture(),bumpScale:.001});
 const outline=new T.Mesh(geo,new T.MeshBasicMaterial({color:config.outlineColor||'#6B4E3D',side:T.BackSide}));
 outline.position.y=.43;outline.scale.setScalar(1.025);parent.add(outline);
 const core=new T.Mesh(geo,material);core.position.y=.43;core.castShadow=true;core.receiveShadow=true;parent.add(core);return core;
}
