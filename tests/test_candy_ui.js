'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
const master=JSON.parse(fs.readFileSync(path.join(root,'data/master.json'),'utf8'));
const candy=JSON.parse(fs.readFileSync(path.join(root,'data/candy-master.json'),'utf8'));
const style=fs.readFileSync(path.join(root,'styles.css'),'utf8');
assert.ok(style.includes('.candy-profile{display:flex;align-items:center;gap:10px;'),
  'Restore the v0.2.4 flex row with centered candy type and chevron');
assert.ok(style.includes('.candy-item-info{display:flex;flex:1;min-width:0;flex-direction:column;gap:4px;justify-content:center}'),
  'Name and special-element description should remain vertically centered');
assert.ok(style.includes('.candy-type-tag{--candy-accent:'),
  'Retain color-coded type labels without top-row grid alignment');
assert.ok(style.includes('.candy-chevron{color:#7890a9;font-size:23px;flex:none;line-height:1}'),
  'Chevron should remain centered immediately after the candy type');
assert.ok(!style.includes('.candy-profile{display:grid;'),
  'Do not reintroduce the v0.2.5 top-aligned four-column grid');
assert.ok(style.includes('@media(max-width:359px){.candy-type-tag{padding:3px 5px;font-size:9px}}'),
  'Restore the original narrow-screen type badge sizing');

const start=app.indexOf('  function candyChoice(id){'),end=app.indexOf('  function chips(options,value,action',start);
assert.ok(start>0&&end>start);
let html='',saved=null,dialog='',toastMessage='',updates=0,settingsCount=0;
const state={master:structuredClone(master),candyMaster:candy,candyRatings:{},
  prefs:{candyTier:'all',candySpecial:'all',candyKind:'all',candyType:'all',search:''},selectedCandy:null};
const types={normal:'ノーマル',fire:'ほのお',water:'みず',electric:'でんき',grass:'くさ',
 ice:'こおり',fighting:'かくとう',poison:'どく',ground:'じめん',flying:'ひこう',
 psychic:'エスパー',bug:'むし',rock:'いわ',ghost:'ゴースト',dragon:'ドラゴン',
 dark:'あく',steel:'はがね',fairy:'フェアリー'};
const levels=[{id:'use',symbol:'◎',label:'優先投入'},{id:'candidate',symbol:'○',label:'投入候補'},
  {id:'hold',symbol:'△',label:'保留'},{id:'save',symbol:'×',label:'温存'}];
const context=vm.createContext({
 state,KEYS:{candy:'candy'},CANDY_IDS:new Set(levels.map(x=>x.id)),CANDY_LEVELS:levels,
 CANDY_KINDS:{regional:'リージョン',mega:'メガシンカ',gmax:'キョダイマックス',legendary:'伝説・幻',evolution:'追加進化待ち'},CANDY_TYPES:types,
 getPokemon:()=>state.master.pokemon,
 normalize:s=>String(s||'').normalize('NFKC').toLowerCase(),
 iconMarkup:p=>'<div class="pokemon-icon"><img alt="" src="/'+p.id+'.png"></div>',
 htmlEscape:s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;'),
 patchResults:(_,mark)=>{html=mark},chips:(items,value,action)=>'<div>'+items.map(x=>'<button data-action="'+action+'">'+x.text+'</button>').join('')+'</div>',
 $:()=>({set innerHTML(v){dialog=v}}),
 setLocal:(_,payload)=>{saved=payload;return true},
 tabPanels:new Map(),renderResults:()=>updates++,updateRatedCounter:()=>settingsCount++,
 dialogClose:()=>{},toast:m=>toastMessage=m,
 Map,Set,Object,Array,Number,JSON
});
vm.runInContext(app.slice(start,end),context);
const families=vm.runInContext('candyFamilies()',context);
assert.equal(families.length,candy.families.length,'All validated families must appear, including new releases');
for(const [id,label,type,members] of [[872,'ユキハミのアメ','ice',[872,873]],[447,'リオルのアメ','fighting',[447,448]]]){
  const matches=families.filter(f=>f.members.includes(id));
  assert.equal(matches.length,1);
  assert.equal(matches[0].label,label);
  assert.equal(matches[0].type,type);
  assert.deepEqual([...matches[0].members],members);
}
const growlitheCandy=families.find(f=>f.id===58);
assert.ok(growlitheCandy,'Existing Growlithe candy must remain available');
assert.equal(growlitheCandy.label,'ガーディのアメ',
  'Hisui forms must not replace the normal-form candy label');
assert.equal(growlitheCandy.type,'fire',
  'Hisui Rock specialty must not change the existing Fire candy type');
assert.equal(growlitheCandy.unknown,false);
assert.deepEqual([...growlitheCandy.members],[58,59]);
assert.deepEqual(growlitheCandy.memberNames,['ガーディ','ウインディ']);
assert.equal(families.filter(f=>f.members.some(id=>id===58||id===59)).length,1,
  'One shared candy family; Hisui forms must not create another candy');

if(families.some(f=>f.id===546)){
 const cottonee=families.find(f=>f.id===546);
 assert.equal(cottonee.label,'モンメンのアメ');
 assert.deepEqual([...cottonee.members],[546,547]);
 assert.equal(cottonee.type,'fairy');
 assert.equal(vm.runInContext('candyBadge',context)(cottonee),'特殊要素なし');
}
const bulba=families.find(f=>f.id===1);
assert.ok(bulba.label.includes('フシギダネ'));
assert.ok(vm.runInContext('candyBadge',context)(bulba).includes('メガシンカ'));
assert.ok(!vm.runInContext('candyBadge',context)(bulba).includes('くさ'), 'Type belongs in its own colored tag');
const mew=families.find(f=>f.id===151);
assert.ok(vm.runInContext('candyBadge',context)(mew).includes('伝説・幻'));
const mankey=families.find(f=>f.id===56);
assert.ok(vm.runInContext('candyBadge',context)(mankey).includes('追加進化待ち'));
for(const id of [52,83,122,215]){
 const regionalOnly=families.find(f=>f.members.includes(id));
 assert.ok(!regionalOnly.special.evolution.length,'regional evolution misclassified: '+id);
}
const pikachu=families.find(f=>f.id===172);
assert.ok(pikachu.label.includes('ピカチュウ'));
assert.ok(pikachu.memberNames.some(n=>n.includes('ピチュー')));
const render=vm.runInContext('renderCandyResults',context);
render({});
assert.ok(html.includes('フシギダネのアメ'));
assert.ok(html.includes('<span class="candy-type-tag" data-type="grass">くさ</span>'));
assert.ok(html.includes('<span class="candy-type-tag" data-type="normal">ノーマル</span>'));
assert.ok(html.includes('<span class="candy-type-tag" data-type="fire">ほのお</span>'));
assert.ok(html.includes('<span class="candy-type-tag" data-type="water">みず</span>'));
assert.equal((html.match(/class="candy-type-tag"/g)||[]).length,families.length);
assert.equal((html.match(/class="candy-chevron"/g)||[]).length,families.length);
const pokemonCard=html.slice(html.indexOf('フシギダネのアメ'));
assert.ok(pokemonCard.indexOf('candy-type-tag')<pokemonCard.indexOf('candy-chevron'),
 'Colored candy type must appear immediately before the top-right chevron');
assert.equal((html.match(/data-action="candy-detail"/g)||[]).length,families.length);
assert.equal((html.match(/data-action="candy-quick-rate"/g)||[]).length,families.length*4);
assert.ok(html.includes('<article class="candy-item"'),"Candy cards need independent profile and grading buttons");
assert.ok(!html.includes('class="candy-status"'),"Old grade badge should disappear");
assert.ok(html.includes('aria-label="フシギダネのアメ：◎（優先投入）に設定"'));
assert.ok(html.includes('title="投入候補"'));
const set=vm.runInContext('setCandyChoice',context);
set('172','use');assert.equal(state.candyRatings['172'],'use');
assert.equal(saved['172'],'use');assert.equal(updates,1);assert.equal(settingsCount,1);
const quick=vm.runInContext('quickCandyRate',context);
quick({dataset:{familyId:'172',tier:'use'}});
assert.equal(state.candyRatings['172'],undefined,"Tapping the same symbol must clear the grade");
assert.equal(updates,2);assert.equal(settingsCount,2);
quick({dataset:{familyId:'172',tier:'use'}});
assert.equal(state.candyRatings['172'],'use',"One tap should restore grade");
assert.equal(updates,3);
state.prefs.candyTier='use';render({});
assert.equal((html.match(/data-action="candy-detail"/g)||[]).length,1);
assert.ok(html.includes('ピカチュウのアメ'));
state.prefs.candyTier='all';state.prefs.candySpecial='any';state.prefs.candyKind='mega';render({});
assert.ok(html.includes('フシギダネのアメ'));
assert.ok(!html.includes('メタモンのアメ')||!candy.families.find(f=>f.members.includes(132))?.special.mega.length);
state.prefs.candyKind='legendary';render({});
assert.equal((html.match(/data-action="candy-detail"/g)||[]).length,9,'Legendary/mythical filter shows nine current candy types');
assert.ok(html.includes('ミュウのアメ'));
assert.ok(!html.includes('マンキーのアメ'));
state.prefs.candyKind='evolution';render({});
assert.equal((html.match(/data-action="candy-detail"/g)||[]).length,1,'Only the Mankey candy family awaits an ordinary evolution');
assert.ok(html.includes('マンキーのアメ'));
assert.ok(!html.includes('ニャースのアメ'));
state.prefs.candyKind='all';render({});
assert.ok(html.includes('ロコンのアメ'),"Any-special mode must include regional forms too");
// A single type is attached to the candy itself, never to evolved members.
state.prefs.candySpecial='all';
state.prefs.candyType='normal';render({});
assert.equal((html.match(/data-action="candy-detail"/g)||[]).length,
 candy.families.filter(f=>f.type==='normal').length);
assert.ok(html.includes('イーブイのアメ'),'Eevee candy is Normal');
assert.ok(!html.includes('ロコンのアメ'),'Vulpix candy must not appear in Normal');
state.prefs.candyType='fire';render({});
assert.ok(html.includes('ロコンのアメ'),'Vulpix candy is Fire even with an Alolan form');
assert.ok(!html.includes('イーブイのアメ'),'Eevee candy must not be Fire because of Flareon');
state.prefs.candyType='water';render({});
assert.ok(html.includes('ウパーのアメ'),'Wooper candy is Water even with Paldean form');
state.prefs.candyType='all';
state.prefs.candySpecial='none';render({});
assert.ok(!html.includes('フシギダネのアメ'),"No-special mode must exclude Mega/Gmax Pokémon");
const currentShell=vm.runInContext('candyShell',context);
assert.ok(currentShell().includes('data-action="candy-special-filter"'));
assert.ok(!currentShell().includes('data-action="candy-kind-filter"'),"Special-kind filter must hide outside 'あり'");
state.prefs.candySpecial='any';
assert.ok(currentShell().includes('data-action="candy-kind-filter"'),"Special-kind filter must show only for 'あり'");
assert.ok(currentShell().includes('placeholder="検索"'));
assert.ok(currentShell().includes('class="candy-tier-name">優先投入</span>'));
assert.ok(currentShell().includes('class="candy-tier-symbol">◎</span>'));
assert.ok(!currentShell().includes('candy-tier-legend'),"No detached legend: grade meaning must be inside the button");
assert.ok(currentShell().includes('特殊要素'));
assert.ok(currentShell().includes('data-action="candy-type-trigger"'),
 'Custom type picker must open from a button');
assert.ok(currentShell().includes('アメのタイプ'));
assert.ok(!currentShell().includes('<select'),
 'Do not use a platform native select');
assert.ok(currentShell().includes('aria-haspopup="listbox"'));
assert.ok(currentShell().includes('aria-expanded="false"'));
state.prefs.candyType='grass';
assert.ok(currentShell().includes('data-type="grass"'));
assert.ok(currentShell().includes('アメのタイプ：くさ'));
state.prefs.candyType='all';
assert.ok(currentShell().includes('全種類'),
 'All special KINDS are distinct from the presence all/any/none selector');
assert.equal((currentShell().match(/data-action="candy-kind-filter"/g)||[]).length,6,
 'Show 全種類 plus five distinct special element categories');
assert.ok(!currentShell().includes('特殊形態の種類'));
assert.ok(currentShell().includes('伝説・幻'));
assert.ok(currentShell().includes('追加進化待ち'));
state.prefs.candySpecial='all';state.prefs.search='ピチュー';render({});
assert.ok(html.includes('ピカチュウのアメ'),'match by any family member name');
state.prefs.search='';
state.selectedCandy='172';
vm.runInContext('candyDetails()',context);
assert.ok(dialog.includes('投入優先度')&&dialog.includes('ピチュー'));
state.master.pokemon.push({key:'1100:default',id:1100,name:'未登録ポケモン',form:'',sleep:'不明',islands:[]});
const pending=vm.runInContext('candyFamilies()',context).find(f=>f.key==='pending:1100');
assert.ok(pending?.unknown);
assert.equal(vm.runInContext('candyBadge',context)(pending),'特殊要素：未確認');
const prefsStart=app.indexOf('  const prefs={...DEFAULT_PREFS,...fromLocal(KEYS.prefs,{})};');
const prefsEnd=app.indexOf('  const state={master,',prefsStart);
assert.ok(prefsStart>0&&prefsEnd>prefsStart);
function migrated(saved){
 const isolated=vm.createContext({
   DEFAULT_PREFS:{tab:'candy',area:0,onlyRated:true,searchGrades:null,
     candySpecial:'all',candyKind:'all',candyTier:'all',candyType:'all'},
   KEYS:{prefs:'prefs'},fromLocal:()=>saved,CANDY_LEVELS:levels,
   CANDY_KINDS:{regional:'リージョン',mega:'メガシンカ',gmax:'キョダイマックス',legendary:'伝説・幻',evolution:'追加進化待ち'},CANDY_TYPES:types,
   SEARCH_GRADE_IDS:['star','double','circle','triangle','cross','none'],Set,Object,Array,Number
 });
 vm.runInContext(app.slice(prefsStart,prefsEnd),isolated);
 return vm.runInContext('prefs',isolated);
}
assert.equal(migrated({candySpecial:'mega'}).candySpecial,'any');
assert.equal(migrated({candySpecial:'mega'}).candyKind,'mega');
assert.equal(migrated({candySpecial:'regional'}).candyKind,'regional');
assert.equal(migrated({candySpecial:'none'}).candySpecial,'none');
assert.equal(migrated({candySpecial:'any',candyKind:'gmax'}).candyKind,'gmax');
assert.equal(migrated({candySpecial:'invalid'}).candySpecial,'all');
assert.equal(migrated({candyType:'ghost'}).candyType,'all',
 'Old v0.2.3 filter must not silently reapply on first custom-picker launch');
assert.equal(migrated({candyType:'fire',candyTypePickerVersion:1}).candyType,'fire',
 'Explicit choice made in current custom picker must survive reload');
assert.equal(migrated({candyType:'invalid',candyTypePickerVersion:1}).candyType,'all');
assert.equal(migrated({}).candyType,'all');
const kindEventStart=app.indexOf("    if(action==='candy-kind-filter'");
const kindEventEnd=app.indexOf("    if(action==='upload-icon')",kindEventStart);
assert.ok(kindEventStart>0&&kindEventEnd>kindEventStart);
let presses=0;
function kindClick(value){
  const scope=vm.createContext({action:'candy-kind-filter',b:{dataset:{value}},
    state,CANDY_KINDS:{regional:'リージョン',mega:'メガシンカ',gmax:'キョダイマックス',
      legendary:'伝説・幻',evolution:'追加進化待ち'},
    save:()=>presses++,render:()=>presses++,Object});
  vm.runInContext(app.slice(kindEventStart,kindEventEnd),scope);
}
state.prefs.candyKind='all';state.prefs.candySpecial='any';
kindClick('mega');
assert.equal(state.prefs.candyKind,'mega');
kindClick('mega');
assert.equal(state.prefs.candyKind,'mega','pressing selected kind preserves its filter');
kindClick('all');
assert.equal(state.prefs.candyKind,'all','全種類 clears the kind constraint only');
render({});
assert.equal((html.match(/data-action="candy-detail"/g)||[]).length,
 candy.families.filter(f=>Object.values(f.special).some(x=>x.length)).length);
assert.equal(presses,6);
state.prefs.candySpecial='all';
state.prefs.candyKind='mega';
render({});
assert.equal((html.match(/data-action="candy-detail"/g)||[]).length,families.length+1,
 '特殊要素「すべて」 includes both special and non-special candies, including the test-only unknown species');
state.prefs.candySpecial='any';
state.prefs.candyKind='all';
render({});
assert.equal((html.match(/data-action="candy-detail"/g)||[]).length,
 candy.families.filter(f=>Object.values(f.special).some(x=>x.length)).length,
 '種類「全種類」 includes all families that have some special element only');
console.log('PASS: dynamic candy family count, new species classification, own-type custom picker/filter, saved choice, two distinct special All controls');
