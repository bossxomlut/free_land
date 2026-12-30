import {defineConfig} from 'vite';
import {resolve} from 'node:path';
import {sharedResidents} from './server/residents.mjs';
import {sharedLand} from './server/shared-land.mjs';
export default defineConfig({plugins:[sharedLand(),sharedResidents()],build:{rollupOptions:{input:{garden:resolve('index.html'),cultivation:resolve('cultivation.html'),world:resolve('world.html'),admin:resolve('admin.html')}}}});
