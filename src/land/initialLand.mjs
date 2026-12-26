export const INITIAL_SIDE=9;
export const INITIAL_AREA=INITIAL_SIDE*INITIAL_SIDE;
export function initialLand(){
 let tiles=[];
 for(let z=3;z<=11;z++)for(let x=3;x<=11;x++)
  tiles.push({x,z,type:x===7&&z===7?'world_tree':'grass'});
 return {size:null,origin:{x:7,z:7},revision:0,tiles};
}
