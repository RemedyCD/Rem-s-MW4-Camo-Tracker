const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const MODES = { m: 'Multiplayer', d: 'DMZ', w: 'Warzone' };

const CLASSES = {
  ar: {
    name: 'Assault rifles', plural: 'assault rifles', launchCount: 8,
    platinum: ['50 headshots', '100 headshots', '25 headshots'],
    harmonic: ['25 double kills', '50 double kills', '2 kills within 10 seconds, 15 times'],
  },
  smg: {
    name: 'SMGs', plural: 'SMGs', launchCount: 5,
    platinum: ['25 kills from behind', '75 kills from behind', '15 kills from behind'],
    harmonic: ['50 hipfire kills', '100 hipfire kills', '25 hipfire kills'],
  },
  sg: {
    name: 'Shotguns', plural: 'shotguns', launchCount: 2,
    platinum: ['50 hipfire kills', '125 hipfire kills', '25 hipfire kills'],
    harmonic: ['2 kills without reloading, 25 times', '2 kills without reloading, 50 times', '2 kills without reloading, 15 times'],
  },
  lmg: {
    name: 'LMGs', plural: 'LMGs', launchCount: 3,
    platinum: ['3 kills without dying, 15 times', '3 kills without taking damage, 50 times', '3 kills without dying, 10 times'],
    harmonic: ['2 kills without releasing the trigger, 25 times', '2 kills without releasing the trigger, 75 times', '2 kills without releasing the trigger, 15 times'],
  },
  mr: {
    name: 'Marksman rifles', plural: 'marksman rifles', launchCount: 3,
    platinum: ['75 kills while prone', '150 kills while prone', '35 kills while prone'],
    harmonic: ['75 one-shot kills', '150 one-shot kills', '45 kills without taking damage from the target'],
  },
  sr: {
    name: 'Sniper rifles', plural: 'sniper rifles', launchCount: 3,
    platinum: ['75 kills while prone', '150 kills while prone', '35 kills while prone'],
    harmonic: ['75 one-shot kills', '150 one-shot kills', '35 one-shot kills'],
  },
  p: {
    name: 'Pistols', plural: 'pistols', launchCount: 4,
    platinum: ['20 kills from behind', '75 kills from behind', '10 kills from behind'],
    harmonic: ['40 hipfire kills', '100 hipfire kills', '20 hipfire kills'],
  },
  l: {
    name: 'Launchers', plural: 'launchers', launchCount: 4,
    platinum: ['2 kills without taking damage, 15 times', '2 kills without taking damage, 50 times', '2 kills without taking damage, 8 times'],
    harmonic: ['10 kills in a match, 7 times', '10 kills in a match, 15 times', '10 kills in a match, 5 times'],
  },
  me: {
    name: 'Melee', plural: 'melee weapon', launchCount: 1,
    platinum: ['3 kills without dying, 15 times', '3 kills without taking damage, 50 times', '3 kills without dying, 10 times'],
    harmonic: ['25 kills from behind', '75 kills from behind', '15 kills from behind'],
  },
};

const nr=n=>`2 kills without reloading, ${n} times`,nd=(k,n)=>`${k} kills without dying, ${n} times`,dm=(k,n)=>`${k} kills without taking damage, ${n} times`,t10=n=>`2 kills within 10 seconds, ${n} times`,t5=n=>`2 kills within 5 seconds, ${n} times`;
const k=(x,a,b,c)=>[a+' '+x,b+' '+x,c+' '+x];
const ads='kills while aiming down sights',pb='point blank kills',ls='longshot kills',mt='mounted kills',hf='hipfire kills',sil='kills with a silencer',hs='headshot kills',dk='double kills',gl='kills with the Miri 40mm launcher',ks=['Destroy 30 killstreaks or vehicles','Destroy 50 killstreaks or vehicles','Destroy 15 killstreaks or vehicles'];

const WEAPONS = [
['Han 86','ar','10 18 25 34 42 50 57 65',[['Smoke',25,k(mt,20,75,10)],['Stormwave',46,k(sil,50,125,25)],['Red',72,[nd(3,15),dm(3,50),nd(3,8)]]]],
['M4','ar','10 18 26 35 44 51 59 64',[['Myriad',26,k(pb,20,75,10)],['Night Ops',51,k(mt,20,75,10)],['Green',72,k('kills from behind',25,100,15)]]],
['Hyeon Burst','ar','10 17 26 32 40 49 55 62',[['Ponderosa',23,[nr(10),nr(30),nr(5)]],['Red Rain',46,k(ls,20,75,10)],['Kitty Kaos',68,k(sil,100,250,45)]]],
['Patriot XMR','ar','12 20 28 36 43 52 59 66',[['Dune Sea',24,k(hf,20,75,10)],['Scorch',49,k(sil,50,125,25)],['Disperse',72,k(ls,30,100,15)]]],
['Kastov 762','ar','10 17 26 33 40 49 57 64',[['Samnim',23,[nd(3,10),dm(5,25),nd(3,5)]],['Raster Aux',48,k(ls,20,75,10)],['Yellow',68,k(hf,30,100,15)]]],
['Oden','ar','12 21 25 33 39 46 53 59',[['Dark Moss',25,k(gl,25,75,15)],['Shale',44,[nr(10),nr(30),nr(5)]],['Hot Rod',65,k(ads,100,250,45)]]],
['Axion','ar','10 19 26 34 41 48 55 62',[['Splinter Rock',23,k(ls,20,75,10)],['Sunset Tropic',45,k(gl,25,75,10)],['Cyan',69,[nr(25),nr(50),nr(15)]]]],
['Cronen Squall','ar','10 17 24 31 39 45 54 60',[['Oni',24,k(pb,20,75,10)],['Urban Smoke',45,k(mt,20,75,10)],['Optical Reverb',67,[nd(3,15),dm(3,50),nd(3,10)]]]],
['Cronen Osprey','ar','13 20 26 34 41 49 56 64',[['In the Weeds',25,k(hf,20,75,10)],['Dark Ichor',50,k(ads,50,125,30)],['Chained',71,[nr(25),nr(100),nr(20)]]],1],
['ISO Nightshade','smg','12 19 25 31 38 44 50 57',[['Asphalt',22,k(ads,50,125,25)],['Black Topo',44,['10 '+dk,'30 '+dk,t10(5)]],['Brown',64,[nd(3,15),dm(3,50),'10 '+ls]]]],
['VEL 46','smg','9 15 22 28 33 40 47 54',[['Jungle Shadow',20,k(ads,50,125,25)],['Ghast',40,k('kills while prone',20,100,10)],['Gunmetal',60,k(hs,20,75,10)]]],
['Wz.55 Striga','smg','12 18 23 29 36 41 47 54',[['Stellation',20,k(sil,50,125,25)],['Rattlesnake',41,k('kills while jumping',20,50,10)],['Dark Tan',60,k(pb,40,100,20)]]],
['PPSh-41','smg','11 17 23 31 38 44 51 57',[['Blackwell',20,['10 '+dk,'30 '+dk,t10(5)]],['Iron',41,k(ls,20,75,10)],['Currents',62,k(ads,100,250,45)]]],
['X-58 Nyx','smg','9 15 20 25 29 35 42 47',[['Sniper Veil',17,k('kills while moving',20,75,10)],['Carbonated',35,k(ls,20,75,10)],['Lime',53,k(hs,40,100,20)]]],
['CSG-35','smg','11 15 19 23 27 31 35 39',[['Polyhedron',16,[nd(3,20),dm(3,30),nd(3,5)]],['Rind',29,k(sil,50,125,30)],['Black Grip',43,k('kills while moving',50,100,20)]],1],
['Rezi 12','sg','11 18 26 30 38 42 47 54',[['Struck Oil',22,k(pb,20,75,10)],['Brushstroke',42,k(ls,10,50,5)],['White Pine',60,k('kills while jumping',40,100,20)]]],
['Warlord','sg','13 19 25 30 37 43 49 55',[['Redshift',21,k('kills while moving',20,75,10)],['Corrupted Clay',41,['10 '+dk,'30 '+dk,t10(5)]],['Magma Ire',60,k('kills while prone',50,125,25)]]],
['JAK 12','sg','11 18 25 32 39 45 52 58',[['Landfall',21,k('kills while jumping',20,75,15)],['High Woods',41,k('kills while not moving',30,150,15)],['Lowtac',61,['40 kills while sliding','100 kills while jumping','20 kills while jumping']]],1],
['FiNN LMG','lmg','12 18 24 30 36 41 47 52',[['Desert Tactics',18,k(pb,20,75,10)],['Green Tiger',38,[nr(10),nr(30),nr(5)]],['Thunderhead',59,k(ls,30,100,15)]]],
['Type 73','lmg','12 19 26 34 41 48 55 61',[['Ash Pine',23,k(mt,20,75,10)],['Outcrop',45,['10 '+dk,'30 '+dk,t10(5)]],['Foxtrail',65,k(hs,40,100,20)]]],
['APOC-338','lmg','9 15 22 26 33 40 44 51',[['Phantom Flux',15,k(hf,20,75,10)],['Mineral',36,k(ls,20,75,10)],['Tiger Swipe',56,k('kills while prone',100,250,45)]]],
['MAR-9','mr','10 19 29 38 45 52 58 69',[['Mangrove',26,k(mt,20,75,10)],['Fungal Grid',49,k('kills while crouched',25,75,15)],['White',73,k(ls,30,100,15)]]],
['Oris 8.6','mr','11 18 27 33 42 49 55 61',[['Hibiscus',27,k('quickscope kills',10,50,5)],['Fire Topo',49,['20 '+dk,'50 '+dk,t10(10)]],['Deep Space',70,[nd(3,15),dm(3,50),nd(3,10)]]]],
['Mosin-Nagant','mr','10 17 25 31 38 47 55 61',[['Ice Sheer',25,k(hs,25,75,15)],['Fractal Snow',47,[nr(10),nr(30),nr(5)]],['Sticker Shock',69,k('kills while focused',100,250,45)]]],
['KG-7 Vulcan','sr','13 22 31 38 47 54 61 69',[['Treeline',22,k(hf,10,25,5)],['Spidersilk',47,k(hs,20,75,10)],['Tension',75,[dm(2,20),dm(2,30),dm(2,10)]]]],
['Astaroth .57','sr','10 15 20 26 32 37 42 48',[['Dry Brush',20,[nd(3,10),dm(3,25),nd(3,5)]],['Backcountry',37,k(mt,20,75,10)],['Dread Plague',54,[t5(20),t5(50),t5(10)]]]],
['Signal 50','sr','10 18 28 35 43 52 57 67',[['Anaconda',28,[t5(10),t5(25),t5(5)]],['Ripplewave',52,k('quickscope kills',20,30,10)],['Sunburn',74,k(ls,40,100,20)]]],
['Sang 9mm','p','9 13 17 21 25 28 31 35',[['Autumn',13,k(ads,25,75,15)],['Snakeskin',25,[nd(3,5),dm(3,15),nd(3,3)]],['Space Time',38,k('kills with akimbo',50,125,25)]]],
['Krait P68','p','10 14 18 22 25 28 32 35',[['Off Grid',13,['15 kills while ledge hanging','50 kills while ledge hanging','10 kills while sliding']],['Urban Flamingo',25,k(pb,15,50,10)],['Smokescreen',38,k(sil,50,125,25)]]],
['.50 GS','p','8 11 14 17 21 25 29 33',[['Frosted',13,k(hs,20,75,10)],['Splatter Ops',25,['7 '+dk,'20 '+dk,t10(5)]],['Red Tiger',37,k(pb,30,75,15)]]],
['Mojave .357','p','9 13 18 22 26 30 35 40',[['Miami',16,['15 one-shot kills','50 one-shot kills','10 kills without taking damage from the target']],['Wallpaper',30,[nr(10),nr(20),nr(5)]],['Garland',44,k(pb,30,75,15)]]],
['PILA','l','6 11 16 21 26 31 36 41',[['Frontier',16,k('direct shot kills',10,25,5)],['Sandwash',31,['5 '+dk,'100 '+dk,t10(3)]],['Digital Fall',46,ks]]],
['RPG-8','l','6 11 16 21 26 31 36 41',[['Digi Bark',16,k('kills while prone',10,25,5)],['Stone Bits',31,k(ls,10,25,5)],['Bubblegum Ops',46,ks]]],
['JOKR','l','6 11 16 21 26 31 36 41',[['Thicket',16,['5 '+dk,'15 '+dk,t10(3)]],['Tectonic',31,k(ls,10,25,5)],['Blue Tiger',46,ks]]],
['PM-40 Anvil','l','6 11 16 21 26 31 36 41',[['Night Snow',16,k('direct shot kills',25,25,10)],['Recursive',31,[nr(5),nr(20),nr(3)]],['Urban Standard',46,k('kills while moving',40,100,20)]]],
['FSS Carbon Edge 1095','me','6 11 16 21 26 31 36 41',[['Raster Lite',16,k('kills while jumping',25,100,15)],['Stockpile',31,k('heavy melee finisher kills',25,75,15)],['Deathbed',46,[t5(25),t5(50),t5(15)]]]],
['ZLR Talonhawk','me','6 11 16 21 26 31 36 41',[['Chemical Remix',16,k('kills while jumping',25,100,15)],['Peat',31,k('heavy melee finisher kills',25,75,15)],['Reef Wash',46,[t5(25),t5(50),t5(15)]]],1]
].map(([name, group, levels, specials, season]) => ({ id: slug(name), name, group, levels: levels.split(' ').map(Number), specials, season }));

const byId = Object.fromEntries(WEAPONS.map(weapon => [weapon.id, weapon]));

const MASTERY = {
m:[['Mercurial Drift','10 kills in a match, 250 times'],['Polyatomic Reforged','3 kills without taking damage, 300 times'],['Orion Reforged','5 kills without dying, 500 times']],
d:[['Chiral','2,500 kills on Tier 3 or higher enemies'],['Ripple Tide','Exfil with 2 lieutenant dog tags in one deployment, 50 times'],['Helio','25,000 kills with Legendary weapons on a max-level Operator']],
w:[['Parallax','5 kills in a match, 300 times'],['Damascus Reforged','2 kills without plating, 200 times'],['Empyros','Top 5 finish with at least 6 kills, 75 times']]};

const TERMINUS = {'han-86':73,m4:73,'hyeon-burst':69,'patriot-xmr':73,'kastov-762':69,oden:66,axion:70,'cronen-squall':68,'cronen-osprey':72,'iso-nightshade':65,'vel-46':61,'wz-55-striga':61,'ppsh-41':63,'x-58-nyx':54,'csg-35':44,'rezi-12':61,warlord:61,'jak-12':62,'finn-lmg':60,'type-73':66,'apoc-338':57,'mar-9':74,'oris-8-6':71,'mosin-nagant':70,'kg-7-vulcan':76,'astaroth-57':55,'signal-50':75,'sang-9mm':39,'krait-p68':39,'50-gs':38,'mojave-357':45,pila:47,'rpg-8':47,jokr:47,'pm-40-anvil':47,'fss-carbon-edge-1095':47,'zlr-talonhawk':47};

const OTHER = [
['Promotional',['Gilded Ruin','Moonlit Pearl'].map(n=>[n,'Pre-order Modern Warfare 4'])],
['BlackCell',[['Infiltrator',{m:'10 double kills with assault rifles',w:'25 ground loot kills with assault rifles'}],['Cell Ops',{m:'20 point blank kills with SMGs',w:'10 hipfire kills with SMGs'}],['Gold Tiger',{m:'3 kills without dying with sniper rifles, 5 times',w:'10 headshot kills with sniper rifles'}],['Whirlpool',{m:'30 longshot kills with LMGs',w:'2 kills without dying with LMGs, 10 times'}],['Intercept',{m:'3 kills in a match with melee weapons, 3 times',w:'5 eliminations in the top 10 with melee weapons'}],['Spinal Verge',{m:'Place 1st on the scoreboard 3 times, after the other five',w:'2 kills within 10 seconds, 10 times, after the other five'}]]],
['CDL',[['Blooming Skulls','CDL Launch Pack 2027 bundle'],...['Carolina Royal Ravens','Cloud9 New York','FaZe Vegas','G2 Minnesota','Los Angeles Thieves','M80 Boston','Miami Heretics','OpTic Texas','Paris Gentle Mates','Riyadh Falcons','Toronto KOI','Vancouver Surge'].map(n=>[n,n+' Team Pack bundle'])]],
['DMZ',[['Hajin','Prestige operators 100 times']]],
['Events',[['Venom Pile','Wager Match event'],['Forest Dusk','30 kills with any melee weapon'],['Woodfall','Complete the challenges for all classes'],['Dusted Chevron','Complete 10 in-game events'],['Classified Weapon','10 kills with a Classified Weapon'],['Slay Drop','Open 3 Slay Drop crates']]],
['Special camos',[['Gold Mosaic','Complete 10 challenges in any Stat track'],['Violet Striker','On Rally Point, kill 300 players and hostiles'],['Litmus','1,500 operator kills in the MW4 beta'],['Prestige Master','Reach Prestige Master level 1,000'],['Gold Excellence','Complete 25 challenges in any Stat track']]]];

const PRESTIGE = ['Pyroclast', 'Pyroclast Terminus', 'Pyroclast Scatter', 'Pyroclast Cascade'];
const WAR_SPOILS = 'Extract 3 Weapon Manuals for this weapon 3 times in DMZ.';
const HOME_CAMOS = ['blooming-skulls', 'gilded-ruin', 'cloud9-new-york', 'gold-mosaic', 'toronto-koi', 'prestige-master'];

const ART = {
  gg: 'gold', pp: 'platinum', hh: 'harmonic-break', dd: 'divergence', ff: 'flashpoint', 'o-war-spoils': 'war-spoils',
};
PRESTIGE.forEach((name, i) => { ART[`y${i}`] = slug(name); });
for (let i = 0; i < 8; i++) ART[`m${i}`] = `military-camo-${i + 1}`;
for (const weapon of WEAPONS) for (const [name] of weapon.specials) ART[`s-${slug(name)}`] = slug(name);
for (const [name] of Object.values(MASTERY).flat()) ART[`x-${slug(name)}`] = slug(name);
for (const [, camos] of OTHER) for (const [name] of camos) ART[`o-${slug(name)}`] = slug(name);
