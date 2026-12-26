// Terrain is derived from the original tiles so edits and future rules remain reversible.
export const rules={
 grass:[
  ['Grassland','#91c979',.015],['Prairie','#83c76b',.11],['Spiritwood','#62ad63',.28],['Sacred Forest','#428c58',.48]],
 sand:[
  ['Sand','#edcf8b',.02],['Dunes','#e4bb71',.18],['Golden Desert','#dba75a',.42],['Golden Wastes','#c99349',.72]],
 stone:[
  ['Rocky Mountains','#b4bac5',.06],['Rocky Hills','#a1abbc',.35],['Mountain Range','#8798af',.95],['Crystal Summit','#7885b7',1.65]],
 water:[
  ['Lake','#77c7d0',-.055],['Blue Marsh','#60bdc9',-.048],['Azure Lake','#43a9c4',-.038],['Jade Depths','#348cbb',-.028]],
 moss:[
  ['Forest Moss','#70ae79',.04],['Moss Garden','#65a974',.15],['Ancient Forest','#509669',.38],['Elderwood Sanctuary','#42805e',.65]],
 meadow:[['Flower Meadow','#a6cb75',.05],['Flower Garden','#9bc968',.16],['Flower Valley','#86b85d',.32],['Flower Sanctuary','#71a657',.55]],
 savanna:[['Dry Savanna','#c8b569',.05],['Golden Hills','#bfa956',.16],['Great Savanna','#b49a49',.34],['Endless Golden Plains','#a9883e',.58]],
 snow:[['Snowfield','#e4edf4',.08],['Snowy Hills','#d5e5f1',.35],['Snowy Range','#c5d9ec',.95],['Frozen Summit','#b6cce5',1.65]],
 ice:[['Glacier','#9cdce9',.08],['Ice Shelf','#86cfdf',.30],['Blue Polar Lands','#6abbd4',.85],['Blue Ice Summit','#529fc4',1.5]],
 volcano:[['Volcanic Rock','#a75842',.08],['Lava Hills','#b55737',.45],['Volcanic Range','#963c30',1.3],['Great Volcano','#702b2b',2.3]],
 crystal:[['Crystal Highlands','#9c91d5',.06],['Crystal Hills','#9184ce',.35],['Crystal Range','#7769bf',.9],['Crystal Sanctum','#6254ad',1.7]],
 canyon:[['Red Canyon','#cb845c',.07],['Red Hills','#bd744d',.32],['Layered Canyon','#aa6547',.85],['Sandstone Gorge','#94543e',1.45]],
 jungle:[['Rainforest','#459c64',.06],['Humid Forest','#388f5b',.23],['Great Green Forest','#277e50',.53],['Deep Rainforest','#206a46',.85]],
 mushroom:[['Mushroom Forest','#a183b8',.05],['Purple Mushroom Garden','#9372ae',.18],['Enchanted Grove','#8163a5',.42],['Sacred Fungal Forest','#6d5195',.73]],
 swamp:[['Swamp','#799a79',-.04],['Mossy Marsh','#688c72',-.02],['Ancient Marsh','#587c65',.02],['Spirit Marsh','#476c5b',.06]],
 river:[['River','#60b8d1',-.14],['Blue River','#4eaccd',-.14],['Great River','#3a99be',-.14],['Azure Waterway','#287fae',-.14]],
 coral:[['Coral Reef','#69c9bd',-.12],['Coral Garden','#57bfb4',-.12],['Coral Bay','#43aca9',-.12],['Jade Coral Sea','#31969b',-.12]],
 world_tree:[['World Tree','#9cce79',.015]]
};
export const offsets=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
export function terrainAt(tile,lookup){
 if(!tile)return null;
 let count=0;
 for(let [dx,dz] of offsets)if(lookup(tile.x+dx,tile.z+dz)?.type===tile.type)count++;
 let level=count>=8?3:count>=5?2:count>=3?1:0;
 let list=rules[tile.type]||rules.grass;level=Math.min(level,list.length-1);
 let [name,color,height]=list[level];// A continuous world-space field gives large regions rolling relief.
 let variation=1+.20*Math.sin(tile.x*.31+tile.z*.17)+.14*Math.cos(tile.z*.39-tile.x*.12);
 return {name,color,height:height>0?height*variation:height,level,neighbors:count};
}
