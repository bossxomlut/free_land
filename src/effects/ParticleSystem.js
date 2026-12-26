import * as T from 'three';
export class ParticleSystem{
 constructor(scene){this.scene=scene;this.items=[];this.textures={};}
 texture(symbol){if(this.textures[symbol])return this.textures[symbol];let c=document.createElement('canvas');c.width=128;c.height=96;let x=c.getContext('2d');x.font='bold 55px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#745e9b';x.fillText(symbol==='sleep'?'zZz':'♥',64,48);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return this.textures[symbol]=t}
 emit(pos,type){let sprite=new T.Sprite(new T.SpriteMaterial({map:this.texture(type),transparent:true,depthTest:false}));sprite.position.copy(pos);sprite.scale.set(.6,.45,1);this.scene.add(sprite);this.items.push({obj:sprite,age:0,life:1.3,kind:'sprite'})}
 ripple(pos){let m=new T.Mesh(new T.RingGeometry(.18,.21,48),new T.MeshBasicMaterial({color:0xfff5d5,transparent:true,side:T.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.copy(pos);m.position.y+=.04;this.scene.add(m);this.items.push({obj:m,age:0,life:1,kind:'ring'})}
 update(dt){this.items=this.items.filter(i=>{i.age+=dt;let f=i.age/i.life;if(f>=1){this.scene.remove(i.obj);i.obj.material.dispose();if(i.kind==='ring')i.obj.geometry.dispose();return false}i.obj.material.opacity=1-f;if(i.kind==='ring')i.obj.scale.setScalar(1+f*5);else i.obj.position.y+=dt*.9;return true})}
 dispose(){this.items.forEach(i=>{this.scene.remove(i.obj);i.obj.material.dispose();if(i.kind==='ring')i.obj.geometry.dispose()});Object.values(this.textures).forEach(t=>t.dispose())}
}
