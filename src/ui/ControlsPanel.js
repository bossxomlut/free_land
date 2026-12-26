export function controls(root){
 const viewport=document.createElement('div');
 viewport.id='viewport';
 viewport.setAttribute('aria-label','Pom-Pom & Friends 3D World');
 root.replaceChildren(viewport);
 return viewport;
}
