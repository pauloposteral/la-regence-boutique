import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const routes=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
for(const [from,to] of [['/pagina-inicial','/'],['/categoria-produto/cafes-tradicionais','/cafes']]){
 test('redirect legacy entrance '+from,()=>{
   assert.ok(routes.includes('path="'+from+'" element={<LegacyEntrance to="'+to+'" />}'));
   assert.match(routes,/Navigate replace to=\{\{ pathname: to, search, hash \}\}/);
   assert.ok(routes.includes('path="'+to+'"'));
   assert.ok(routes.includes('path="*" element={<NotFound />}'));
 });
}
