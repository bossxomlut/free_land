import * as T from 'three';
export const themes=[
 {name:'Warm Daylight',bg:'#E8F3EE',top:'#FFFBF2',bottom:'#C4A484',sun:'#FFF5E0',power:1.15,stars:0},
 {name:'Sunset',bg:'#F7DFCF',top:'#FFE0C2',bottom:'#9E7668',sun:'#FFAC81',power:1.05,stars:.2},
 {name:'Starry Night',bg:'#1F2544',top:'#7B8CDE',bottom:'#2E3254',sun:'#C9D8F5',power:.65,stars:.95}
];
export function lighting(scene){
 let hemi=new T.HemisphereLight(0xffffff,0xffffff,1.65);scene.add(hemi);
 let sun=new T.DirectionalLight(0xffffff,1.15);sun.position.set(4,9,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9});sun.shadow.bias=-.0005;sun.shadow.normalBias=.025;scene.add(sun);
 return theme=>{scene.background=new T.Color(theme.bg);scene.fog=new T.FogExp2(theme.bg,.015);hemi.color.set(theme.top);hemi.groundColor.set(theme.bottom);sun.color.set(theme.sun);sun.intensity=theme.power}
}
