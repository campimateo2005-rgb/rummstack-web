# js/three-rummstack.min.js

Es three.js 0.188 (licencia MIT) con sólo lo que usa `js/mueble3d.js`: pesa unos 150 KB al bajar y se carga recién cuando alguien llega al 3D.
Para rearmarlo (otra versión o una pieza más de three), en una carpeta aparte: `npm i three@0.188.0 esbuild`, crear `e.js` con las líneas de abajo y correr
`npx esbuild e.js --bundle --minify --format=esm --legal-comments=inline --outfile=three-rummstack.min.js`.

```js
export {WebGLRenderer,Scene,PerspectiveCamera,Color,Group,Mesh,BoxGeometry,PlaneGeometry,CylinderGeometry,CircleGeometry,BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,MeshPhysicalMaterial,MeshBasicMaterial,LineBasicMaterial,LineSegments,Sprite,SpriteMaterial,CanvasTexture,TextureLoader,DirectionalLight,HemisphereLight,PMREMGenerator,Vector3,Box3,SRGBColorSpace,RepeatWrapping,MirroredRepeatWrapping,PCFSoftShadowMap,PCFShadowMap,VSMShadowMap,ACESFilmicToneMapping,AgXToneMapping,NeutralToneMapping,AdditiveBlending,FrontSide,DoubleSide,TorusGeometry,SphereGeometry,MathUtils} from 'three';
export {OrbitControls} from 'three/addons/controls/OrbitControls.js';
export {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
export {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
```
