// Continuous, deterministic terrain fields in grid coordinates.
const smooth=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.max(0,Math.min(1,t));
export function hash2(x,z,seed=0){
 let h=Math.imul(x|0,374761393)^Math.imul(z|0,668265263)^Math.imul(seed|0,1274126177);
 h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;
}
function noise(x,z,seed){
 let ix=Math.floor(x),iz=Math.floor(z),u=smooth(x-ix),v=smooth(z-iz);
 return mix(mix(hash2(ix,iz,seed),hash2(ix+1,iz,seed),u),
            mix(hash2(ix,iz+1,seed),hash2(ix+1,iz+1,seed),u),v);
}
function fields(x,z){
 let broad=noise(x*.052,z*.052,7);
 let warp=noise(x*.091+13,z*.091-6,19);
 let rolling=.60*noise(x*.13,z*.13,31)+.27*noise(x*.29,z*.29,32)+.13*noise(x*.62,z*.62,33);
 let ridge=1-Math.abs(2*noise(x*.105+warp*1.6,z*.105-warp,44)-1);
 let dune=.5+.5*Math.sin(x*.83+z*.27+warp*7);
 return {broad,rolling,ridge,dune};
}
function heightFor(type,level,f,x,z){
 if(type==='grass'&&x>=2.5&&x<=11.5&&z>=2.5&&z<=11.5){
 return .025+f.rolling*.13+f.broad*.04;
 }
 switch(type){
 case 'volcano':{
 let ring=Math.exp(-Math.pow((f.ridge-.76)/.15,2));
 return .08+[.18,.75,2.1,4.5][level]*(.18+.82*ring)*(.55+.65*f.broad);
 }
 case 'canyon':{
 let h=f.ridge*[.18,.8,2.2,4.1][level];
 return .05+h*.45+Math.floor(h*3)/3*.55;
 }
 case 'snow':
 case 'ice':
 case 'crystal':
 case 'stone': {
 let multiplier={snow:.85,ice:.75,crystal:.85,volcano:1.25,canyon:.72}[type]||1;
 let strength=[.20,.85,2.4,4.8][level]*multiplier;
 return .10+strength*(.12+.88*Math.pow(f.ridge,2.2))*(.42+f.broad*.9)+f.rolling*.12;
 }
 case 'sand':return .035+[.14,.55,1.10,1.75][level]*(.25+.48*f.dune+.27*f.broad);
 case 'meadow':
 case 'savanna':
 case 'grass':return .025+[.20,.55,1.15,1.85][level]*(.22+f.rolling*.85+f.broad*.35);
 case 'jungle':
 case 'mushroom':
 case 'moss':return .035+[.28,.75,1.4,2.15][level]*(.20+f.rolling*.8+f.broad*.4);
 case 'swamp':return -.06+f.rolling*.12;
 case 'river':
 case 'coral':
 case 'water':return -.13+Math.sin(xWave(f))* .009;
 case 'world_tree':return .035;
 default:return .05;
 }
}
function xWave(f){return f.rolling*12}
export function sampleTerrain(x,z,lookup,info){
 let x0=Math.floor(x),z0=Math.floor(z),u=smooth(x-x0),v=smooth(z-z0);
 let cells=[[x0,z0,(1-u)*(1-v)],[x0+1,z0,u*(1-v)],[x0,z0+1,(1-u)*v],[x0+1,z0+1,u*v]];
 let f=fields(x,z),height=0,total=0,parts=[];
 for(let [cx,cz,w] of cells){
 if(w<1e-8)continue;
 let tile=lookup(cx,cz);if(!tile)continue;
 let level=info(tile).level;parts.push({tile,weight:w});height+=heightFor(tile.type,level,f,x,z)*w;total+=w;
 }
 if(!total){
 let tile=lookup(Math.round(x),Math.round(z));
 if(tile){parts=[{tile,weight:1}];height=heightFor(tile.type,info(tile).level,f,x,z);total=1}
 }
 if(total){height/=total;for(let p of parts)p.weight/=total}
 return {height,parts,fields:f};
}
