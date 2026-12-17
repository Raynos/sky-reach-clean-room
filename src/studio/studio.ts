import { Vector3 } from 'three';
import { bus } from '../core/events';
import type { Game } from '../game/game';
import { ITEM_LIST } from '../game/data/items';
import { BOARD_HANDLING, type BoardHandling } from '../player/boardHandling';
import { LIGHT_NAMES, lightFromQuery, setLight, type Light } from '../render/look';
import { RUN_TO_PIER, TAM_LAUNCH, type LaunchVariant } from '../world/kitewickJourney';
import { isMillstoneRoad, MILLSTONE_OUTBOUND, MILLSTONE_RETURN } from '../world/millstoneRoutes';
import type { RoadMode } from '../world/windRoads';
import { MILLSTONE_RACE } from '../world/millstoneJob';
import { BoardTrial, boardCuts, type Cut } from './boards';
import { Delivery } from './delivery';
import { CrownTrial, crownTakes, EARLIER_QUESTS, type CrownTake } from './crown';
import { encounters, EncounterTrial, type Encounter } from './encounters';
import { Meadow, meadowTakes, type MeadowTake } from './meadow';
import { previewWake } from '../world/zoneMovers';
import { DockTrial, families, type Family } from './dock';
import { highTakeFromURL, heightsTakes, startHeights } from './heights';
import './studio.css';

const scenes = {
  hunts:'Wick’s Twelve',
  launch: 'Fly Kitewick', meadow:'Sparring', range:'Kite range', whale: 'Mossback', heights: 'Heights', orchard: 'Orchard Run', boards: 'Boards', millstone: 'Millstone', encounters: 'Encounters', crown: 'Storm Crown', light: 'Light', tide: 'Lantern Tide', market: 'Market day', world: 'Westgate', home:'Oda’s kite', kestrel:'Kestrel', keepsakes:'Keepsakes',
};
type Scene = keyof typeof scenes;
const launches = { passenger: 'Passenger', pilot: 'Pilot', handoff: 'Handoff' };
const whaleTakes = { alongside:'Alongside', camp:'On his back', wake:'The flukes' };
const roadNames = { branch: 'Choose a branch', trace: 'Keep my turn' };
const stops = ['Square', 'Workshop', 'Westgate', 'Orchard', 'In flight'];
const isScene = (s:string): s is Scene => Object.hasOwn(scenes, s);
const east = Math.PI / 2;

/** A separate entry in development and the private build. All changes live in memory. */
export function openStudio(game: Game, params: URLSearchParams) {
  const { zone, player, rig, rpg, input, hud } = game;
  const town = zone.kitewick!;
  const roads = zone.windRoads;
  const delivery=new Delivery(game);
  const dock=new DockTrial(game,params);
  const boards=new BoardTrial(game,params);
  let raceReady=false, inField=false;
  const whale = game.sites.get('mossback')!.anchor!;
  const bar = document.createElement('aside');
  bar.id = 'studio';
  bar.dataset.ui = '';
  bar.setAttribute('aria-label', 'Sky Reach playtest');
  document.body.append(bar);
  const requested = params.get('studio') ?? '';
  const jewels=ITEM_LIST.filter(d=>d.kind==='charm');
  let jewel=jewels.find(d=>d.id===params.get('item'))??jewels.find(d=>d.id==='charm_acorn')!;
  let wh: keyof typeof whaleTakes = params.get('variant')==='camp'?'camp':params.get('variant')==='wake'?'wake':'alongside';
  const spar=params.get('variant')??'';
  let trial:MeadowTake=Object.hasOwn(meadowTakes,spar)?spar as MeadowTake:'ram';
  let high = highTakeFromURL(params.get('variant'));
  let encounter:Encounter=params.get('variant')==='suli'?'suli':params.get('variant')==='pim'?'pim':params.get('variant')==='ring'?'ring':params.get('variant')==='step'?'step':'bell';
  let crownTake: CrownTake = params.get('variant') === 'harrow' ? 'harrow' : params.get('variant') === 'gale' ? 'gale' : 'locks';
  let swimTime = 0;
  let stage: Scene = isScene(requested) ? requested : 'launch';
  let launch: LaunchVariant = params.get('variant') === 'pilot' ? 'pilot' : params.get('variant') === 'passenger' ? 'passenger' : 'handoff';
  let mode: RoadMode = params.get('variant') === 'branch' ? 'branch' : 'trace';
  let tune: BoardHandling = params.get('variant') === 'easy-catch' ? 'easy-catch' : params.get('variant') === 'classic' ? 'classic' : 'deep-carve';
  let light: Light = lightFromQuery(params.get('look'));
  function relight(){
    if (stage==='tide' && light==='tide') light='plum';
    setLight(game.engine,light);
    game.lanterns.preview(light==='tide',stage!=='world' && stage!=='tide');
  }
  let stop = 0, outside = false, open = false, hidden = false, locked = false, armed = false;
  let ticket = '', elapsed = 0, lastPhase = '';
  let millstoneLeg: string = MILLSTONE_OUTBOUND;
  const pt = new Vector3();
  const cursor = new Vector3();
  const mobile = () => hud.layout !== 'desk';
  const place = (x:number,y:number,z:number,yaw:number,board=false) => {
    player.resetRide(pt.set(x,y,z),yaw);
    if (board) { player.toggleBoard(); player.boardHold=true; }
    rig.snapBehind(yaw,-0.12);
  };

  bar.innerHTML = `
    <div class="st-head">
      <button class="st-nav" data-do="nav" aria-expanded="false"></button>
      <div class="st-choices" role="group" aria-label="Take"></div>
      <button class="st-again" data-do="again" aria-label="Restart take" title="Restart take (Z)">↻</button>
      <button class="st-hide" data-do="hide" title="Hide controls (H)" aria-label="Hide controls">−</button>
    </div>
    <button class="st-show" data-do="hide" aria-label="Show controls">◇</button>
    <div class="st-actions"></div>
    <div class="st-help" role="status"></div>
    <div class="st-list" hidden>
      <small>Sky Reach &ensp;/&ensp; V2 workshop</small>
      ${Object.entries(scenes).map(([id,name])=>'<button data-scene="'+id+'">'+name+' <span>›</span></button>').join('')}
      <p>Temporary session · Reload to start over</p>
      ${import.meta.env.MODE === 'studio' ? '<a href="../">← Back to the journal</a>' : ''}
    </div>`;
  const element = (cls:string)=>bar.querySelector<HTMLElement>('.st-'+cls)!;
  const cue = (text:string, seconds=6)=>{
    element('help').textContent = text;
    element('help').style.opacity = text ? '1' : '0';
    elapsed = seconds;
  };
  const fightTrial=new EncounterTrial(game,cue,()=>paintActions());
  const meadow=new Meadow(game,cue,()=>paintActions());
  const crown=new CrownTrial(game,cue,()=>paintActions());
  function menu(show:boolean){
    open = show;
    element('list').hidden = !open;
    element('nav').setAttribute('aria-expanded', String(open));
    game.paused = open || game.menus.isOpen;
    input.uiOpen = open || game.menus.isOpen || !!rpg.dialog.current;
  }
  function setHidden(){
    hidden = !hidden;
    bar.classList.toggle('st-hidden',hidden);
    hud.root.classList.toggle('st-launch-hidden',hidden&&stage==='launch');
    menu(false);
  }
  function options():[string,string][]{
    if(stage==='launch')return Object.entries(launches);
    if(stage==='range')return Object.entries(families);
    if(stage==='meadow')return Object.entries(meadowTakes);
    if(stage==='encounters')return Object.entries(encounters);
    if(stage==='crown')return Object.entries(crownTakes);
    if(stage==='boards')return Object.entries(boardCuts);
    if(stage==='heights')return Object.entries(heightsTakes);
    if(stage==='whale')return Object.entries(whaleTakes);
    if(stage==='orchard')return (['easy-catch','deep-carve','classic'] as const).map(key=>[key,BOARD_HANDLING[key]]);
    if(stage==='millstone')return Object.entries(roadNames);
    if(stage==='light')return Object.entries(LIGHT_NAMES).filter(([k])=>k!=='old');
    return [];
  }
  const active=()=>stage==='heights'?high:stage==='range'?dock.family:stage==='encounters'?encounter:stage==='boards'?boards.cut:stage==='meadow'?trial:stage==='crown'?crownTake:stage==='whale'?wh:stage==='launch'?launch:stage==='orchard'?tune:stage==='millstone'?mode:light;
  function paintBar(){
    element('nav').textContent=scenes[stage]+' ⌄';
    const opts=options();
    element('choices').innerHTML=opts.map(([key,name],i)=>
      '<button data-take="'+key+'" aria-label="'+name+'" title="'+name+'" aria-pressed="'+(active()===key)+'"><b>'+String.fromCharCode(i+65)+'</b><span>'+name+'</span></button>').join('');
    for(const el of bar.querySelectorAll<HTMLElement>('[data-scene]'))el.setAttribute('aria-pressed',String(stage===el.dataset.scene));
    bar.classList.toggle('st-range',stage==='range');
    hud.root.classList.toggle('st-tide',stage==='tide');
    hud.root.classList.toggle('st-play',stage!=='heights'&&stage!=='world'&&stage!=='hunts'&&stage!=='range'&&stage!=='meadow'&&stage!=='crown'&&stage!=='encounters');
    hud.root.classList.toggle('st-meadow',stage==='heights'||stage==='meadow'||stage==='range');
    hud.root.classList.toggle('st-crown',stage==='crown'||stage==='encounters');
    bar.classList.toggle('st-meadow',stage==='heights'||stage==='meadow'||stage==='range');
    bar.classList.toggle('st-crown',stage==='crown'||stage==='encounters');
    bar.classList.toggle('st-mill',stage==='millstone');
    bar.classList.toggle('st-world',stage==='world'||stage==='hunts');
    bar.classList.toggle('st-boards',stage==='boards');
    paintActions();
  }
  function paintActions(){
    bar.classList.toggle('st-trail',stage==='hunts' && inField);
    const phase=town.state.phase;
    const fight=fightTrial.fighting||(stage==='crown' && !crown.ready && !crown.finished);
    hud.root.classList.toggle('st-fighting',fight);
    bar.classList.toggle('st-fighting',fight);
    hud.root.classList.toggle('st-inspect',stage==='boards'&&boards.inspecting);
    const action=(id:string,name:string)=>'<button data-do="'+id+'">'+name+'</button>';
    const next=phase==='moored'?'Launch':phase==='berth'?'Meet the Gull':phase==='broadside'?'Sail home':'';
    const take=stage==='hunts'?huntActions(action):
      stage==='keepsakes'?action('swap-kit','Next charm ›')+action('inspect','Inspect')+action('closet','Bag')+action('hero','Character'):
      stage==='range'?action('swap-kit',dock.title+' &ensp;›')+action('inspect','Inspect')+'<span class="st-tally">'+dock.hits+(dock.hits<3?' / 3':' ✓')+'</span>':
      stage==='encounters'?(fightTrial.ready?action('begin','Start'):''):stage==='boards'?boards.actions(action):stage==='meadow'?(meadow.ready?action('begin','Start'):meadow.finished?action('round','Next encounter'):''):stage==='launch' ? (next ? action('sail',next) : '')+
      action('outside',outside?'With rider':'See outside') : stage==='light' ? action('next',stops[stop]+' &nbsp;›') :
      stage==='millstone' ? millstoneActions(action) : stage==='crown' ? (crown.ready ? action('begin','Start') : crown.finished ? action('again','Fight again') : '') : '';
    const sun = stage!=='range'&&stage!=='boards'&&stage!=='millstone'&&stage!=='meadow'&&stage!=='light' && stage!=='tide' && stage!=='world' ? action('sun',light==='tide'?'◌ Tide':light==='paper'?'☀ Paper':'☀ Plum') : '';
    const name=options().find(([key])=>key===active())?.[1]??'';
    const html=(name?'<strong>'+name+'</strong>':'')+take+(stage==='keepsakes'||stage==='hunts'?'':sun);
    if(ticket!==html){
      ticket=html;
      element('actions').innerHTML=html;
    }
  }
  function huntActions(action:(id:string,name:string)=>string):string {
    const tracked=rpg.bounties.tracked;
    return (!inField && tracked && !tracked.done ? action('trail',(mobile()?'':'G · ')+'To the hunt') : '') +
      action('wick',(mobile()?'':'V · ')+(tracked?.done?'Collect at Wick’s':inField?'Back to Wick':'Open book'));
  }
  // Only this workshop offers a lift. Combat, proof, bounty contracts,
  // equipment, collection and the island populations stay on the normal path.
  function visitWick(){
    inField=false;
    paintActions();
    const start=town.node.localToWorld(cursor.set(12.68,.072,7.37));
    place(start.x,start.y,start.z,town.node.rotation.y+.476);
    rpg.dialog.close();
    game.menus.open('bounty',rpg.bounties.hasTurnIn?'':'twelve');
  }
  function followHunt(){
    const tracked=rpg.bounties.tracked;
    if(!tracked||tracked.done)return;
    const target=game.director.spawner.ambient.find(rec=>rec.fromBounty===tracked.id);
    if(!target){ cue('Follow the pin on your map to this poster.',4);return }
    const center=target.g.center;
    const island=game.world.byId.get(tracked.location??'')?.def;
    const angle=island?Math.atan2(island.x-center.x,island.z-center.z):0;
    // Approach along the contour, away from the pickup in the Belfry
    // and with a clear sightline past the tents and giant mushrooms.
    const aim=center.clone(); aim.y+=1.1;
    let score=-Infinity;
    const start=new Vector3(),eye=new Vector3();
    for(let i=0;i<24;i++){
      const a=angle+Math.PI*(.5+(i%2)+Math.floor(i/2)/12);
      const x=center.x+9*Math.sin(a),z=center.z+9*Math.cos(a);
      const y=game.physics.groundY(x,z,center.y+4,12);
      if(y===null||!game.physics.isOpenGround(cursor.set(x,y+.06,z)))continue;
      const rim=island?Math.hypot(x-island.x,z-island.z)/island.r:.5;
      if(rim>.92)continue;
      eye.set(x,y+1.55,z);
      const rank=(game.physics.lineOfSight(eye,aim)?20:0)-8*Math.abs(.64-rim)-Math.abs(y-center.y);
      if(rank>score){score=rank;start.copy(cursor)}
    }
    if(score===-Infinity){cue('Follow the pin on your map to this island.',4);return}
    rpg.dialog.close();
    place(start.x,start.y,start.z,Math.atan2(center.x-start.x,center.z-start.z));
    inField=true;
    paintActions();
    cue('');
  }
  function millstoneActions(action: (id: string, name: string) => string): string {
    if(delivery.watching)return action('send','Back to rider');
    if(armed||roads.active||!roads.get(MILLSTONE_OUTBOUND))return '';
    const ready=roads.get(millstoneLeg);
    return (ready?action('send',ready.cargo==='freight'?'Follow freight':'Follow mail'):'')
      +(ready?.cargo==='post'?action('freight','Freight'):'')
      + action('millstone-out','Outward') + action('millstone-back','Return') + action('millstone-race','Race');
  }
  function stageMillstone(id:string,race=false):void {
    if (!roads.millstone.canTurn(id)) return;
    delivery.stop();
    millstoneLeg = id;
    roads.cancel();
    raceReady=race;
    const start=race?MILLSTONE_RACE:roads.definitions.get(id)!.start;
    place(start.x, start.y, start.z, id === MILLSTONE_RETURN ? Math.PI : -.2, true);
    armed = true;
    paintActions();
    if(race){
      cue('Move to start. Take the blue hollow and beat the freight into town.',9);
      return;
    }
    cue(id === MILLSTONE_RETURN ? 'Ride ahead. Bank left for the hollow and right for freight.'
      : 'Ride ahead. Bank left for freight and right for the hollow.', 7);
  }
  function atLight(){
    if(stop===0)place(-120,258.08,21.9,1.84);
    if(stop===1)place(-125,258.08,17.6,Math.PI);
    if(stop===2)place(zone.start.x,zone.start.y,zone.start.z,zone.startYaw);
    if(stop===3)zone.orchardRun.reset(player);
    if(stop===4){
      town.restore({phase:'berth'});
      town.boardingPoint(pt);
      place(pt.x,pt.y+.04,pt.z,-east);
    }
  }
  function whaleView(){
    const trail=wh!=='camp';
    rig.cineTarget=rig.cine=trail?1:0;
    hud.root.classList.toggle('st-outside',trail);
    if(trail)frameWhale();
    else if(player.platform?.id==='mossback')rig.snapBehind(whale.rotation.y,-.12);
  }
  function frameWhale(){
    const tall=innerHeight>innerWidth;
    const a=swimTime*.19;
    if(wh==='alongside'){
      const x=48.4+11.4*Math.sin(a);
      const z=85.7+15*Math.cos(a*.7);
      rig.cinePos.set(x,-16+11*Math.sin(a+.17),z);
      rig.cineLook.set(tall?18:13,-13,48+5*Math.sin(a*.86));
    }else{
      rig.cinePos.set(-64+32*Math.sin(a),10+16*Math.cos(a*.67),tall?-153:-136);
      rig.cineLook.set(0,-11,-54+17*Math.cos(a));
    }
    whale.localToWorld(rig.cinePos);
    whale.localToWorld(rig.cineLook);
  }
  function restart(){
    menu(false);
    delivery.stop();
    raceReady=false;
    game.menus.close();
    rpg.dialog.close();
    outside=locked=armed=inField=false;
    hud.root.classList.remove('st-outside');
    rig.cine=rig.cineTarget=0;
    fightTrial.leave();
    meadow.leave();
    crown.leave();
    boards.leave();
    game.newGame();
    // Standalone board trials always finish on the market street.
    zone.orchardRun.setOpeningArrival(stage==='world');
    game.time=game.engine.time=0;
    game.timeScale=1;
    player.boardHandling=tune;
    relight();
    roads.setMode(mode);
    const touch=mobile();
    rig.launch.leave(true);
    previewWake(zone, stage==='encounters'&&encounter==='pim'?'windfall':stage==='encounters'&&(encounter==='bell'||encounter==='suli')?'belfry':stage==='launch');
    if(stage==='launch'){
      rpg.core.unlock('threaded_line');
      if(launch==='pilot')place(-89.5,258.09,20,east,true);
      else {
        const start=town.node.localToWorld(cursor.copy(TAM_LAUNCH));
        place(start.x,start.y,start.z,launch==='handoff'?RUN_TO_PIER:1.22);
        if(launch==='handoff')rig.launch.bench(town.node.position,true);
      }
      cue(launch==='pilot'?'Launch and ride straight off the pier into the rising current.':
        launch==='handoff'?(touch?'Tap Launch, then push the stick forward.':'G to launch · Hold W to run from Tam’s to the pier'):
        touch?'Tap Launch. Walk across the square as the wing opens.':'Launch with G. Walk with WASD. V takes you outside.',9);
    }else if(stage==='boards'){
      boards.start();
      cue(touch?'Swipe to turn · Push forward to fly':'Drag to turn · [ and ] swap boards · V changes view · W to fly',5);
    }else if(stage==='range'){
      dock.start();
      cue(dock.caption(touch),5);
    }else if(stage==='meadow'){
      meadow.start(trial);
    }else if(stage==='heights'){
      startHeights(game,high,cue);
    }else if(stage==='encounters'){
      fightTrial.start(encounter);
    }else if(stage==='crown'){
      crown.start(crownTake);
    }else if(stage==='whale'){
      swimTime=0;
      const p=whale.localToWorld(cursor.set(1.08,.36,-15.8));
      place(p.x,p.y,p.z,whale.rotation.y);
      whaleView();
      cue(wh==='camp'?'Explore the camp. Try the board at the edge.':'Choose B to walk to the shrine.',3);
    }else if(stage==='orchard'){
      zone.orchardRun.reset(player);
      cue(tune==='classic'?'Original board. Pull back to turn around.':touch?'Ride straight for gold. Swipe down on the right first for blue. Pull back after touchdown to stop.':'W for the gold line · Look down first to dive for blue · S after touchdown · Z to reset',7);
    }else if(stage==='millstone'){
      rpg.core.unlock('threaded_line');
      stageMillstone(MILLSTONE_OUTBOUND);
    }else if(stage==='kestrel'){
      // Use the same cast-off, pilot and fans as a charter in the story.
      // Reset movement first, including when restarting from the helm.
      player.resetRide(zone.start,zone.startYaw);
      rpg.dev.completeQuest('mq01');
      rpg.dev.completeQuest('mq02');
      rpg.dev.addMarks(15);
      rpg.shop.buy('corwin','service:skiff');
      cue(touch?'Push forward. Look up to climb. Tap the board to hop off.':
        'W to fly · Look up to climb · R to hop over the rail',7.2);
    }else if(stage==='home'){
      // This is the repeatable ride on a completed save. Fly with the
      // same marshal and the same wind, with no end card on touchdown.
      const quest=rpg.core.state.quests;
      quest.active=[];
      quest.completed=[...EARLIER_QUESTS,'mq10'];
      quest.tracked=null;
      for(const flag of ['starter_ram','zephra_freed','kitewick_home','oda_ride_ready','oda_last_ride'])rpg.core.setFlag(flag);
      rpg.core.unlock('board');
      rpg.core.inventory.add('board_plank',1,{required:true,silent:true,equip:true});
      rpg.dev.setLevel(12);
      const start=game.sites.pos('oda_ride_start')!;
      place(start.x-1.47,start.y+.136,start.z-.43,1.589);
      rig.snapBehind(1.589,-.038);
      cue(touch?'Tap Fly with. Call the board, then push forward.':'F to fly with Oda · R to mount · Hold W onto the bridge',6.7);
    }else if(stage==='hunts'){
      const quest=rpg.core.state.quests;
      quest.active=[];
      quest.completed=[...EARLIER_QUESTS,'mq10'];
      quest.tracked=null;
      rpg.dev.setLevel(9);
      for(const flag of ['starter_ram','zephra_freed','kitewick_home','shrine_order:ember','shrine_order:gale','shrine_order:echo'])rpg.core.setFlag(flag);
      for(const unlock of ['board','gust','threaded_line','great_updraft'] as const)rpg.core.unlock(unlock);
      for(const id of ['board_swift','fan_storm','xbow_thunder'])rpg.core.inventory.add(id,1,{required:true,silent:true,equip:true});
      rpg.core.inventory.add('tonic_major',5,{silent:true});
      rpg.bounties.refresh();
      visitWick();
    }else if(stage==='keepsakes'){
      rpg.dev.setLevel(12);
      rpg.core.inventory.add('board_plank',1,{required:true,silent:true,equip:true});
      rpg.core.unlock('board');
      for(const piece of jewels)rpg.core.inventory.add(piece.id,1,{required:true,silent:true});
      rpg.equip(jewel.id);
      const start=town.node.localToWorld(cursor.set(-11.55,.072,1.22));
      place(start.x,start.y,start.z,town.node.rotation.y);
      rig.snapBehind(town.node.rotation.y,-.063);
      cue(`Wear any of the ${jewels.length} charms. Open Character and choose Charm to see it on your bag.`,7);
    }else if(stage==='market'){
      const start=town.node.localToWorld(cursor.set(-15.14,.072,1.22));
      place(start.x,start.y,start.z,town.node.rotation.y);
      rig.snapBehind(town.node.rotation.y,-.045);
      cue(touch?'Tap Play, then tap on gold three times.':'F to play · F on gold three times · Walk away to leave',5.4);
    }else if(stage==='tide'){
      rpg.unlockShrine('westgate');
      const bell=game.lanterns.stops.find(s=>s.key==='westgate')!.bell.pos;
      place(bell.x+.57,bell.y-.53,bell.z-1.71,1.63);
      rig.snapBehind(1.63,.043);
      cue(touch?'Ring the lamp. Then ride to Lanternwood.':'F to ring the lamp · F again to ride the tide',6);
    }else if(stage==='light'){
      atLight();
      cue(touch?'A and B change the sun. C brings the Lantern Tide. Tap the location to move on.':'[ and ] switch lighting mid-flight · V changes location · R calls the board',7);
    }else { place(zone.start.x,zone.start.y,zone.start.z,zone.startYaw);cue(''); }
    paintBar();
    remember();
  }
  function remember(){
    const q=new URLSearchParams(location.search);
    q.set('studio',stage);q.set('look',light);
    if(stage==='light'||stage==='world'||stage==='tide'||stage==='market'||stage==='home'||stage==='kestrel'||stage==='keepsakes'||stage==='hunts')q.delete('variant');
    else q.set('variant',active());
    if(stage==='range')q.set('item',dock.item);
    else if(stage==='keepsakes')q.set('item',jewel.id);
    else q.delete('item');
    boards.remember(q);
    history.replaceState(null,'','?'+q);
  }
  function choose(key:string){
    if(stage==='boards'){
      boards.choose(key as Cut);
      paintBar();remember();return;
    }
    if(stage==='light'){
      light=lightFromQuery(key);
      relight();
      cue(LIGHT_NAMES[light],2);
      paintBar();remember();
      return;
    }
    if(stage==='whale'){
      wh=key as keyof typeof whaleTakes;
      whaleView();
      cue('');paintBar();remember();
      return;
    }
    if(stage==='range'){
      dock.family=key as Family;
      dock.equip();
      cue(dock.caption(mobile()),4);
      paintBar();remember();return;
    }
    if(stage==='meadow')trial=key as MeadowTake;
    else if(stage==='heights')high=highTakeFromURL(key);
    else if(stage==='encounters')encounter=key as Encounter;
    else if(stage==='crown')crownTake=key as CrownTake;
    else if(stage==='launch')launch=key as LaunchVariant;
    else if(stage==='orchard')tune=key as BoardHandling;
    else if(stage==='millstone'){
      mode=key as RoadMode;
      roads.setMode(mode);
      stageMillstone(millstoneLeg);
      paintBar();remember();
      return;
    }
    else return;
    restart();
  }
  function act(name:string){
    if(name==='nav'){menu(!open);return}
    if(name==='hide'){setHidden();return}
    // Keep the pointer released across a direct transfer from the
    // workshop picker to the book. The browser can grant a late lock.
    if(stage==='hunts'&&(name==='wick'||name==='trail')&&(rpg.dead||game.director.respawning))return;
    if(stage==='hunts'&&name==='wick'){
      visitWick();
      if(open)menu(false);
      return;
    }
    if(open)menu(false);
    if(stage==='boards'&&['coat','cloth','fit','lens','ride','bench','outside','sail'].includes(name)){
      if(name==='bench'){restart();return}
      boards.act(name==='outside'?'lens':name==='sail'?'ride':name);
      cue('');paintActions();remember();return;
    }
    switch(name){
      case 'trail':if(stage==='hunts')followHunt();return;
      case 'inspect':
        if(stage==='range'){dock.equip();game.menus.inspect('ranged');}
        if(stage==='keepsakes')game.menus.inspect('charm');
        return;
      case 'hero':game.menus.open('char');return;
      case 'closet':game.menus.open('bag');return;
      case 'swap-kit':
        if(stage==='range'){dock.next();cue('');paintActions();remember();}
        if(stage==='keepsakes'){
          const current=rpg.equipped.charm?.itemId;
          jewel=jewels[(jewels.findIndex(d=>d.id===current)+1)%jewels.length];
          rpg.equip(jewel.id);
          cue(jewel.name,1.6);remember();
        }
        return;
      case 'again':if(stage==='millstone')stageMillstone(millstoneLeg);else restart();return;
      case 'begin':if(stage==='encounters')fightTrial.release();else if(stage==='crown')crown.release();else meadow.release();return;
      case 'round':if(stage==='meadow')choose(meadow.next);return;
      case 'sun':light=light==='plum'?'paper':light==='paper'?'tide':'plum';relight();remember();break;
      case 'next':if(stage==='light'){stop=(stop+1)%stops.length;restart();}return;
      case 'sail':
        if(stage!=='launch')return;
        if(town.state.phase==='moored'){
          town.launch(launch);
          cue(launch==='pilot'?'Ride east. Follow the rising light.':launch==='handoff'?'':'Look up. The village is lifting.',3);
        }else if(town.state.phase==='berth'){town.dock();cue('Stay aboard until the ships draw level.');}
        else if(town.state.phase==='broadside')town.sailHome();
        break;
      case 'outside':
        if(stage==='millstone'){
          if(delivery.watching)delivery.stop();
          else if(!armed&&!roads.active)delivery.follow(millstoneLeg);
          cue('');paintActions();return;
        }
        if(stage==='whale'){choose(wh==='camp'?'alongside':'camp');return;}
        if(stage!=='launch')return;
        outside=!outside;
        hud.root.classList.toggle('st-outside',outside);
        rig.cineRate=outside?4:5;
        rig.cineTarget=outside?1:0;
        cue(outside&&!mobile()?'V returns to the rider.':'',2);
        break;
      case 'millstone-out':stageMillstone(MILLSTONE_OUTBOUND);break;
      case 'millstone-back':stageMillstone(MILLSTONE_RETURN);break;
      case 'millstone-race':stageMillstone(MILLSTONE_OUTBOUND,true);break;
      case 'send':act('outside');return;
      case 'freight':delivery.follow(millstoneLeg,true);cue('');break;
    }
    paintActions();
  }
  bar.addEventListener('click',(event)=>{
    const b=(event.target as HTMLElement).closest('button');
    if(!b)return;
    const d=b.dataset;
    if(d.scene&&isScene(d.scene)){stage=d.scene;stop=0;restart();}
    else if(d.take)choose(d.take);
    else if(d.do)act(d.do);
    b.blur();
  });
  addEventListener('keydown',(e)=>{
    if(game.menus.isOpen||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
    const keys: Record<string,string>={KeyZ:'again',KeyH:'hide',KeyG:stage==='encounters'?'begin':stage==='meadow'?meadow.finished?'round':'begin':stage==='crown'?crown.finished?'again':'begin':'sail',KeyV:stage==='range'?'swap-kit':stage==='light'?'next':'outside',KeyT:'nav'};
    if(stage==='range')keys.KeyI='inspect';
    if(stage==='hunts'){keys.KeyG='trail';keys.KeyV='wick'}
    if(open&&e.code==='Escape')keys.Escape='nav';
    if(e.code==='BracketLeft'||e.code==='BracketRight'){
      const opts=options();
      if(!opts.length)return;
      const i=opts.findIndex(([key])=>key===active());
      choose(opts[(i+opts.length+(e.code==='BracketRight'?1:-1))%opts.length][0]);
    }else if(keys[e.code])act(keys[e.code]);
    else return;
    e.stopImmediatePropagation();e.preventDefault();
  },true);
  rpg.core.bus.on('bountiesChanged',()=>{if(stage==='hunts')paintActions()});
  rpg.core.bus.on('equipmentChanged',({slot,itemId})=>{
    if(stage==='keepsakes'&&slot==='charm'&&itemId&&game.menus.isOpen){
      jewel=jewels.find(d=>d.id===itemId)??jewel;
      remember();
      return;
    }
    if(stage!=='range'||slot!=='ranged'||!itemId||!game.menus.isOpen)return;
    dock.fromPack(itemId);paintBar();remember();
  });
  bus.on('questFlag',({flag})=>{
    if(stage!=='range'||flag!=='kite_target_shot')return;
    dock.hits++;
    if(dock.hits===3)cue('Three kites! Corwin calls you a dockhand.',3);
    paintActions();
  });
  bus.on('windRoad',({id,status,reason})=>{
    if(stage!=='millstone'||!isMillstoneRoad(id))return;
    if(status==='armed'){millstoneLeg=id;armed=false;}
    if(status==='lost'&&reason!=='cancelled')cue('Walk onto a gust if you catch the lower floor. Turn the vane to try again.',5);
    if(status==='woven'){
      const race=roads.millstone.state.race;
      if(race==='won'||race==='lost')cue(race==='won'?'You won! Look for Dell by the desk.':'The carrier arrived first. Try the hollow next time.',5);
      else cue(mobile()?'Pull back after landing. Follow the delivery or take the return trip.':'Hold S after landing to stop. V follows the delivery. Drag to orbit.',5);
    }
    if(status==='arrived'&&id===millstoneLeg&&!roads.active&&!armed&&!delivery.watching)cue('Step off the board to sign the receipt. The opposite vane opens the next leg.',6);
    paintActions();
  });
  game.onUpdate.push((dt)=>{
    fightTrial.update();
    meadow.update();
    crown.update();
    const moving=Math.hypot(input.move.x,input.move.y)>.11;
    if(stage==='boards'&&boards.inspecting){
      if(moving||player.mode!=='board'||!player.boardHold){
        boards.release();cue('');paintActions();
      }else boards.frame(dt);
    }
    const riding=(stage==='orchard'||stage==='boards') && !player.boardHold && player.mode==='board' && player.vel.lengthSq()>20;
    bar.classList.toggle('st-riding',riding && !open);
    if(riding && elapsed>0)cue('');
    if(moving&&stage==='launch'&&launch==='pilot'&&town.state.phase==='moored')act('sail');
    if(armed&&moving){
      armed=false;
      if(raceReady){
        raceReady=false;
        if(!roads.millstone.startRace())cue('Wait for the next freight basket and try again.',5);
      }else roads.begin(millstoneLeg,mode);
      paintActions();
    }
    if(delivery.watching){
      delivery.frame(dt);
      if(!delivery.watching){paintActions();cue('Step off the board to sign the receipt.',5)}
    }
    if(stage==='whale' && wh!=='camp'){
      swimTime+=dt;
      if(moving)choose('camp');
      else frameWhale();
    }
    if(outside){
      const a=town.time*.036+.34;
      const distance=innerWidth<innerHeight?101:59;
      rig.cinePos.copy(town.node.position).add(cursor.set(-Math.sin(a)*distance,18+town.state.unfurl*10,Math.cos(a)*distance));
      rig.cineLook.copy(town.node.position).y+=6+town.state.unfurl*5;
    }
    if(elapsed>0 && (elapsed-=dt)<=0)element('help').style.opacity='0';
    if(locked!==!!document.pointerLockElement){
      locked=!!document.pointerLockElement;
      if(locked&&stage==='range')cue('[ ] family · V next weapon · I inspect · H hide',4);
      else if(locked&&stage==='hunts')cue(inField?'':'G to the hunt · V for Wick’s book',4);
      else if(locked&&stage!=='boards'&&stage!=='world'&&stage!=='meadow'&&stage!=='crown'&&stage!=='encounters')cue('T scenes · [ ] take · Z restart · H hide · G launch · V view',4);
    }
    if(stage==='launch'&&lastPhase!==town.state.phase){lastPhase=town.state.phase;paintActions()}
  });
  restart();
}
