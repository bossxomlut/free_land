import {PomPom} from './PomPom.js';
import {Mallow} from './Mallow.js';
import {Bobo} from './Bobo.js';
import {renderConfig} from '../config/library.js';
export function createCharacter(parent,spec){
 const config=renderConfig(spec),C={pom:PomPom,mallow:Mallow,bobo:Bobo}[config.id];
 return new C(parent,config);
}
export function removeCharacter(p){
 p.root.removeFromParent();p.root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
}
