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
for(const from of ['/cesta','/cestas']){
 test('baskets shortcut '+from+' leaves for the order site',()=>{
   assert.ok(routes.includes('path="'+from+'" element={<BasketsShortcut />}'));
   assert.ok(routes.includes('const BASKETS_URL = "https://pedir.cafelaregence.com.br/cesta";'));
   assert.match(routes,/window\.location\.replace\(BASKETS_URL \+ search\)/);
 });
}
