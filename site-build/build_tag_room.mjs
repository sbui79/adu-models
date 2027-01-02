// Builds tag-your-room.html, where visitors tag their own photo. Run: node site-build/build_tag_room.mjs
// The page's behaviour is in pixel-layers/tag-room.js and its look in pixel-layers/pixel-layers.css. Names and rooms come from ITEMS in customize.html.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import {execFileSync} from 'node:child_process';
const ROOT=path.resolve(import.meta.dirname,'..'), BASE='https://sbui79.github.io/adu-models/', URL_=BASE+'tag-your-room.html';
const src=fs.readFileSync(path.join(ROOT,'customize.html'),'utf8'), a=src.indexOf('const ITEMS=['), ITEMS=vm.runInNewContext('('+src.slice(a+12,src.indexOf('\n];',a)+2)+')');
// Left out: things a photo does not show, and doubles of something already in the list.
const SKIP='bart surge streamer smartbulbs protector mesh safety controllers mop nightlights lockbox nonslip guesttowels blackout toiletseat sheets'.split(' ');
// key: [name in the picker, words for the search]. Without an entry the site's own name is used for both.
const NAME={console:['TV stand','tv stand'],rug:['Rug','area rug'],chair:['Armchair','accent armchair'],plant:['Plant','faux plant indoor'],lart:['Wall art','framed wall art'],speakers:['Speakers','bookshelf speakers'],range:['Range or stove','30 inch range'],micro:['Microwave','countertop microwave'],stools:['Counter stools','counter height bar stools'],pendants:['Pendant light','pendant light'],
 bed:['Bed','queen bed frame'],mattress:['Mattress','queen mattress'],bedding:['Bedding','queen duvet cover set'],nightstands:['Nightstand','nightstand'],lamps:['Table lamp','table lamp'],mirror:['Mirror','wall mirror'],vanity:['Bathroom vanity','bathroom vanity'],vmirror:['Bathroom mirror','bathroom mirror'],towels:['Towels','bath towel set'],sconce:['Bathroom light','bathroom vanity light'],wd:['Washer and dryer','washer and dryer set'],
 bistro:['Patio set','outdoor patio bistro set'],planters:['Planter','large outdoor planter'],olights:['Porch light','outdoor wall light'],daybed:['Daybed','daybed'],bins:['Storage bins','storage bins'],plush:['Plush toy','plush stuffed animal'],kbooks:['Picture books','kids picture books'],grab:['Grab bar','bathroom grab bar'],throws:['Throw blanket','throw blanket'],pillows:['Throw pillows','throw pillow covers'],ottoman:['Ottoman or pouf','ottoman'],
 baskets:['Basket','woven storage basket'],wallshelf:['Wall shelf','floating wall shelf'],candles:['Candles','candle set'],glasses:['Glasses','drinking glasses set'],canisters:['Jars and canisters','kitchen canister set'],caddy:['Shower caddy','shower caddy'],showercurtain:['Shower curtain','shower curtain'],bathset:['Soap dispenser set','bathroom accessories set'],overtoilet:['Over-toilet shelf','over the toilet storage'],levers:['Door handle','door lever handle'],
 smokedet:['Smoke alarm','smoke and carbon monoxide alarm'],stickvac:['Cordless vacuum','cordless stick vacuum'],kbmouse:['Keyboard and mouse','wireless keyboard and mouse'],petbowls:['Pet bowls','raised pet bowls'],cocktail:['Cocktail glasses','cocktail glass set'],string:['String lights','outdoor string lights'],pathlights:['Path lights','solar path lights'],wallclock:['Wall clock','wall clock'],pillowsbed:['Bed pillows','bed pillows'],teepee:['Play tent','kids play tent'],kidstable:['Kids table and chairs','kids table and chairs set'],
 gamesys:['Video game system','video game console'],games:['Board games','family board games'],blocks:['Building bricks','classic building bricks'],projector:['Projector','portable projector'],hairdryer:['Hair dryer','hair dryer'],cookware:['Pots and pans','cookware set'],luggage:['Luggage rack','folding luggage rack'],curtains:['Curtains','curtains 84 inch'],firepit:['Fire pit','tabletop fire pit'],desklamp:['Desk lamp','desk lamp'],kettle:['Kettle','electric kettle'],lock:['Door lock','smart door lock'],thermostat:['Thermostat','smart thermostat'],doorbell:['Doorbell','video doorbell']};
// Common pieces our furnishing lists do not have: [key, room, name, words for the search, group].
const MORE=[['dining','Dining','Dining table','dining table','furniture'],['diningchairs','Dining','Dining chairs','dining chairs set of 2','furniture'],['chandelier','Dining','Chandelier','chandelier','lighting'],['vase','Living','Vase','decorative vase','decor'],['ceilinglight','Living','Ceiling light','flush mount ceiling light','lighting'],['wallsconce','Living','Wall sconce','wall sconce','lighting'],['ceilingfan','Living','Ceiling fan','ceiling fan with light','lighting'],['blinds','Living','Window blinds','window blinds','textiles'],
 ['crib','Play','Crib','baby crib','furniture'],['kfaucet','Kitchen','Kitchen faucet','kitchen faucet','decor'],['bfaucet','Bath','Bathroom faucet','bathroom faucet','decor']];
const LIGHT='floorlamp lamps pendants sconce olights desklamp string pathlights'.split(' '), CLOTH='rug bedding curtains towels bathmat pillows throws pillowsbed showercurtain outrug doormat playmat'.split(' ');
const group=(k,t)=>LIGHT.includes(k)?'lighting':CLOTH.includes(k)?'textiles':t==='F'?'furniture':'AT'.includes(t)?'appliances':'decor';
// Color in the search: y = yes; a = only black or white (a steel fridge measures as gray, which finds the wrong thing); n = no, such as a TV or a plant.
const color=(k,g,t)=>k==='plant'||t==='T'||t==='K'&&k!=='plush'?'n':g==='appliances'?'a':'y';
const rows=[...ITEMS.filter(r=>!SKIP.includes(r[0])).map(([k,t,room,name])=>{const [n,q]=NAME[k]||[name,name.toLowerCase()],g=group(k,t);return [k,room,n,q,g,color(k,g,t)]}),...MORE.map(r=>[...r,'y'])];
for(const k of Object.keys(NAME)) if(!rows.some(r=>r[0]===k)) throw new Error('no such item: '+k);
if(new Set(rows.map(r=>r[0])).size!==rows.length||new Set(rows.map(r=>r[2])).size!==rows.length) throw new Error('two items share a key or a name');
const ROOMS=[['Living','Living room'],['Dining','Dining'],['Bedroom','Bedroom'],['Kitchen','Kitchen'],['Bath','Bathroom'],['Entry','Entry and laundry'],['Play','Kids and play'],['Outdoor','Porch and patio']];
const data={tag:'homedesign0bc-20',quick:'sofa coffee rug chair lamps lart curtains pillows bed dining plant pendants'.split(' '),rooms:ROOMS,items:rows};
// The browser itself blocks any other address: a photo could not be sent out even if a script tried.
const CSP="default-src 'none'; script-src 'self' https://gc.zgo.at; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https://adu-interiordesigns.goatcounter.com; connect-src 'self' https://adu-interiordesigns.goatcounter.com; base-uri 'none'; form-action 'none'";
const title='Tag your room: turn a room photo into a shopping list', desc='Open a photo of your room, tap the pieces you like and get a shopping list of similar ones. Your photo stays on your device.';
const DISC='As an Amazon Associate I earn from qualifying purchases.';
fs.writeFileSync(path.join(ROOT,'tag-your-room.html'),`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | ADU and Interior Designs</title><meta name="description" content="${desc}"><link rel="canonical" href="${URL_}">
<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:image" content="${BASE}studio/golden-pin.jpg"><meta property="og:url" content="${URL_}">
<meta name="twitter:card" content="summary_large_image"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="stylesheet" href="model.css"><link rel="stylesheet" href="pixel-layers/pixel-layers.css">
</head><body>
<header class="bar"></header>
<main>
<section class="tr-head"><h1>Tag your room</h1><p class="lead">Open a photo of your room, tap the pieces you like and get a shopping list of similar ones.</p></section>
<section class="tr-start" id="tr-start">
  <div class="tr-choose"><label class="btn" for="tr-file">Choose a photo</label><input type="file" id="tr-file" accept="image/*"><button type="button" class="btn ghost" id="tr-sample">Try it on a sample room</button></div>
  <p class="mut">Your photo stays on this device. It is not uploaded, and its location is never read. <a href="privacy.html#tag-your-room">How this works</a></p>
</section>
<p id="tr-status" role="status"></p>
<section class="tr-work" id="tr-work" hidden>
  <div class="tr-left">
    <div class="tr-photo" id="tr-photo"><canvas id="tr-canvas" role="img" aria-label="Your room photo"></canvas><div id="tr-tags"></div></div>
    <p class="tr-hint" id="tr-hint">Tap a piece in the photo to tag it.</p>
    <div class="tr-tools"><button type="button" class="btn ghost" id="tr-add">Add a piece</button><button type="button" class="btn ghost" id="tr-other">Change photo</button><a class="btn ghost" id="tr-see" href="#tr-right" hidden>See your list</a></div>
    <div class="pl-bar" id="tr-groups" hidden><div role="group" aria-label="Show on the photo"></div></div>
  </div>
  <div class="tr-right" id="tr-right"><h2>Your shopping list</h2>
    <p class="mut small">${DISC} Links open Amazon searches for similar pieces.</p>
    <p class="mut" id="tr-empty">Nothing tagged yet.</p>
    <ol id="tr-list"></ol>
    <div class="tr-tools" id="tr-save" hidden><button type="button" class="btn" id="tr-picture">Save picture</button><button type="button" class="btn ghost" id="tr-print">Print</button><button type="button" class="btn ghost" id="tr-clear">Start over</button></div>
    <p class="tr-mark"><a class="pl-mark" href="#pixel-layers">Powered by Pixel Layers</a></p>
  </div>
</section>
<section id="pixel-layers"><h2>What Pixel Layers does here</h2>
  <p>Pixel Layers is our own photo tagging tool. On this site it does two things:</p>
  <ul><li><b>Keeps tags in layers.</b> Show only the lighting or only the furniture, here and on our room looks and ADU plans.</li><li><b>Measures color.</b> When you tag a piece in your photo, it reads the color at that spot and adds it to the search. Room light can shift a color, so change it if it looks wrong.</li></ul>
  <p>It does not recognize what is in a photo. You name the pieces in yours, and the markers on our own pictures are set by us.</p>
</section>
</main>
<footer></footer>
<dialog id="tr-pick" aria-labelledby="tr-pick-title"><form method="dialog" class="tr-line"><h2 id="tr-pick-title">What is this piece?</h2><button class="tr-x" aria-label="Close">×</button></form><input type="search" id="tr-find" aria-label="Find a piece" placeholder="Type to search: sofa, lamp, rug…" maxlength="40" autocomplete="off"><div id="tr-options"></div></dialog>
<div id="tr-sheet" aria-hidden="true"></div>
<script type="application/json" id="tr-data">${JSON.stringify(data).replace(/</g,'\\u003c')}</script>
<script defer src="pixel-layers/core.js"></script><script defer src="pixel-layers/tag-room.js"></script>
<script src="calculator/analytics.js"></script><script data-goatcounter="https://adu-interiordesigns.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
</body></html>
`);
console.log('tag-your-room.html:',rows.length,'pieces to pick from');
execFileSync('python3',['-I',path.join(ROOT,'site-build/clean_patch.py'),'--root',ROOT],{stdio:'inherit'});
