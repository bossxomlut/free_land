import {INITIAL_AREA} from './initialLand.mjs';
export function treeGrowth(area){
 const growthArea=Math.max(1,area/INITIAL_AREA);
 const level=Math.max(0,Math.floor(Math.log(growthArea)/Math.log(4)+1e-9));
 const names=['Primordial Sprout','Golden Elder Tree','Luminous World Tree','Celestial World Tree','Eternal World Tree'];
 return {level,name:names[level]||('World Tree · '+(level+1)),scale:1+Math.log2(growthArea)*.13};
}
