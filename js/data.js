// =====================================================================
//  OYUN VERİLERİ
// =====================================================================
const RES = { scrap: { icon: "🔩", name: "Scrap" }, food: { icon: "🥫", name: "Food" }, crystal: { icon: "💠", name: "Ki Crystal" } };

const HEROES = {
  miku: { name: "Miku", role: "Clan Leader · Attack", hp: 165, atk: 36, unlock: 0, bio: "The last surviving ninja of the Kurogane Clan. Rebellious and proud.",
    skills: [["Shadow Strike", "Skill · 30 Ki", "Blinks to the weakest enemy and deals 2.5x damage"], ["Pride of the Last Blood", "Passive", "+25% attack while below 50% HP"], ["Kurogane Heir", "Passive", "Takes 15% less damage. Each enemy she defeats restores 12% of her HP and 25 Ki"], ["Clan Leader", "Passive", "While Miku stands, every ally deals +10% damage. She always leads the team"], ["Seal Awakening", "Ult · 100 Ki", "Her clan seal ignites: whole team deals +30% damage for 2 rounds, then she strikes the weakest enemy for 2.5x damage"]] },
  kagari: { name: "Kagari", role: "Area damage · Fire", hp: 100, atk: 22, unlock: 0, bio: "Heir of the noble Akagane Clan. Miku's closest friend.",
    skills: [["Crimson Fan", "Skill · 30 Ki", "A wall of fire hits all enemies and burns them for 2 rounds"], ["Noble Flame", "Passive", "+20% damage to burning enemies"], ["Phoenix Awakening", "Ult · 100 Ki", "A fire phoenix deals heavy damage to all enemies and burns them for 2 rounds"]] },
  iwao: { name: "Iwao", role: "Defense · Shield", hp: 230, atk: 12, unlock: 2, bio: "A silent giant sworn to the Akagane Clan. Protects Kagari.",
    skills: [["Iron Wall", "Skill · 30 Ki", "Team takes 40% less damage for 2 rounds"], ["Sworn Shield", "Passive", "Draws half of the attacks aimed at Kagari"], ["Like a Mountain", "Ult · 100 Ki", "All enemies must attack him for 2 rounds, he takes 80% less damage"]] },
  hotaru: { name: "Hotaru", role: "Support · Healer", hp: 105, atk: 16, unlock: 4, bio: "A confident woman who heals with her firefly drones.",
    skills: [["Swarm of Light", "Skill · 30 Ki", "Heals the most wounded ally"], ["Light of Hope", "Passive", "While alive, the team gains Ki faster"], ["Thousand Fireflies", "Ult · 100 Ki", "Heals the whole team, cleanses burn, poison and silence, and moves everyone up in the turn order"]] },
  shiden: { name: "Shiden", role: "Control · Scout", hp: 110, atk: 21, unlock: 6, bio: "Raised by the enemy, then switched sides. Miku doesn't trust him.",
    skills: [["Violet Lightning", "Skill · 30 Ki", "Strikes the enemy with the highest attack and stuns it for 1 turn (bosses are only slowed)"], ["Infiltration", "Passive", "Gathers 40% faster on the map, +50% resources"], ["Storm Web", "Ult · 100 Ki", "Lightning hits all enemies and pushes them back in the turn order, 60% chance to stun for 1 turn"]] },
  renji: { name: "Renji", role: "Assassin · Wind", hp: 105, atk: 30, unlock: -1, bio: "A wandering swordsman who rides the wind. Laughs too much, misses nothing.",
    skills: [["Gale Cut", "Skill · 30 Ki", "Slashes the two closest enemies for 1.6x damage each"], ["Tailwind", "Passive", "Moves and attacks faster than anyone"], ["Tempest Dance", "Ult · 100 Ki", "Strikes every enemy three times"]] },
  yuki: { name: "Yuki", role: "Ranged · Ice", hp: 95, atk: 24, unlock: -1, bio: "The silent ice ninja of a frozen northern clan. Cold to strangers, fiercely loyal to friends.",
    skills: [["Frost Needle", "Skill · 30 Ki", "Pierces the toughest enemy for 2.2x damage and freezes it (bosses are only slowed)"], ["Winter Heart", "Passive", "Frozen enemies take her hits without fighting back"], ["Blizzard", "Ult · 100 Ki", "Ice storm damages all enemies, 70% chance to freeze them: frozen enemies skip a turn and the next hit shatters for +30%"]] },
  goro: { name: "Goro", role: "Bruiser · Mech", hp: 200, atk: 20, unlock: -1, bio: "A scrapyard brawler with a home-made rocket arm. Loud, stubborn and impossible to knock down.",
    skills: [["Rocket Punch", "Skill · 30 Ki", "2.4x damage and knocks the enemy back in the turn order"], ["Scrap Plating", "Passive", "Built tough: high HP"], ["Overdrive", "Ult · 100 Ki", "Heals 35% HP and gets +50% attack for the rest of the battle"]] },
};
const TEAM_MAX = 5;   // five a side, like a strike team
const SUMMON_HEROES = ["renji", "yuki", "goro"];
// basic attacks: free, build Ki
const BASIC = { miku: "Moon Slash", kagari: "Ember Fan", iwao: "Shield Bash", hotaru: "Firefly Shot", shiden: "Kunai Throw", renji: "Wind Cut", yuki: "Ice Shard", goro: "Scrap Punch" };
// who strikes back when hit by a melee basic attack, and how often
const COUNTER = { iwao: 0.4, goro: 0.3, miku: 0.2 };
// ---- Ekipman ----
const RARITY = [
  { name: "Common",  color: "#b8b2a8", mul: 1 },
  { name: "Rare",    color: "#4fa3ff", mul: 1.6 },
  { name: "Epic",     color: "#b06bff", mul: 2.4 },
  { name: "Legendary", color: "#ffb53a", mul: 3.5 },
];
const SLOTS = {
  weapon: { name: "Weapon", icon: "🗡️", names: ["Rusty Tantō", "Steel Katana", "Plasma Blade", "Emberclaw"] },
  armor:  { name: "Armor",  icon: "🦺", names: ["Leather Vest", "Carbon Fiber Armor", "Nano Weave", "Titan Plate"] },
  charm:  { name: "Charm",  icon: "📿", names: ["Scrap Necklace", "Ki Core", "Clan Seal", "Phoenix Feather"] },
};

// ---- Günlük görevler ----
const QUESTS = [
  { k: "win",    text: "Win 3 battles",                  n: 3,  rw: { crystal: 15 } },
  { k: "build",  text: "Start 1 building upgrade",      n: 1,  get rw() { return { scrap: worth("scrap", 0.5, 150) }; } },
  { k: "train",  text: "Train 20 troops",                  n: 20, get rw() { return { food: worth("food", 0.5, 150) }; } },
  { k: "lvl",    text: "Level up a hero",     n: 1,  rw: { crystal: 10 } },
  { k: "gather", text: "Gather resources twice on the map",    n: 2,  get rw() { return { scrap: worth("scrap", 0.5, 100), food: worth("food", 0.5, 100) }; } },
  { k: "ult",    text: "Use 3 ults in battle",          n: 3,  rw: { crystal: 10 } },
];

// ---- Hikâye ---- (konuşan: kahraman adı, "boss" ya da null = anlatıcı)
const SPEAKERS = { boss: "Crimson Mask", fang: "Scarlet Fang", warlord: "Venom Warlord", violet: "Violet Shadow", colossus: "Iron Colossus" };
const STORY = {
  intro: { title: "Ash and Pride", lines: [
    [null, "Ten years after the Great Collapse. The cities are ash, the sky the color of rust."],
    ["miku", "The Kurogane Clan... Once, anyone in these lands trembled at our name."],
    ["miku", "Now only I remain. But a Kurogane never kneels."],
    ["kagari", "Trying to carry the whole world alone again, Miku?"],
    ["miku", "Kagari. What is the noble heir of Akagane doing in these ruins?"],
    ["kagari", "Keeping my word. I swore an oath to you the night your clan fell, remember?"],
    ["miku", "...I remember. Fine. We'll raise this shelter together."],
    ["kagari", "Scrap first, then food. Then fire for those who destroyed your clan."],
    [null, "Tip: Tap buildings to upgrade them. Attack camps from the Map. Equip gear in Heroes."],
  ] },
  iwao: { title: "The Sworn Shield", lines: [
    [null, "In the raiders' camp, a giant of a man bound in chains..."],
    ["kagari", "Iwao?! I thought you were dead!"],
    ["iwao", "My lord. My oath to Akagane still stands."],
    ["miku", "So this giant is your bodyguard. Not much of a talker, is he?"],
    ["iwao", "Words make no shield, daughter of Kurogane. I do."],
    ["miku", "Hm. I like that. Welcome, big guy."],
  ] },
  hotaru: { title: "Lights in the Dark", lines: [
    [null, "Hundreds of tiny lights appear in the dark. Fireflies... or drones?"],
    ["hotaru", "Wait! You have wounded. I can help."],
    ["miku", "Who are you? How did you survive out here alone?"],
    ["hotaru", "Hotaru. My drones close wounds, and I look after myself. Long story."],
    ["hotaru", "You're Miku, aren't you? The last ninja of Kurogane. I've heard your story."],
    ["miku", "My story isn't over yet. Join us, and we'll write the ending together."],
    ["hotaru", "I was hoping you'd say that."],
  ] },
  boss5: { title: "Crimson Mask", lines: [
    [null, "Someone in a red mask waits in the middle of the camp."],
    ["boss", "The ghost of Kurogane! I was among those who burned your clan, you know."],
    ["miku", "Keep talking. The more you talk, the less breath you have left."],
    ["kagari", "Miku, don't let your rage blind you. We strike together."],
    ["boss", "Come then. I'll scatter your ashes to the wind!"],
  ] },
  boss5_after: { title: "A Name", lines: [
    ["boss", "I was... only a pawn. The one who gave the order... the Violet Shadow..."],
    ["miku", "The Violet Shadow? Who is that? Talk!"],
    [null, "The Crimson Mask breathed his last. But a name was enough to hunt."],
  ] },
  boss10_after: { title: "Ash and Iron", lines: [
    ["fang", "Laugh while you can... The Violet Shadow already knows your name."],
    ["shiden", "He isn't lying. Every camp we burn, the fortress hears about it."],
    ["miku", "Good. Let him hear. Let him lose sleep the way I did."],
    [null, "Scarlet Fang's camp is silent. Only two camps of the Wastelands remain."],
  ] },
  boss15: { title: "Green Teeth", lines: [
    [null, "A hulking figure in a green oni mask blocks the path, bubbling vials hanging from his belt."],
    ["warlord", "More rats from the Wastelands. The mist usually kills them before I have to."],
    ["hotaru", "Those vials... that's where the poison in this valley comes from."],
    ["iwao", "Then we break the vials. And the man carrying them."],
    ["warlord", "Hah. Try it, little shield."],
  ] },
  boss15_after: { title: "The Retreat", lines: [
    [null, "The Venom Warlord smashes a vial at his feet. Thick green smoke swallows the clearing."],
    ["warlord", "Not here. Come to the bridge, Kurogane. I'll be waiting with my whole army."],
    ["kagari", "He ran. Cowards with armies are the most dangerous kind."],
    ["miku", "Then we'll be ready for his whole army. The bridge, then."],
  ] },
  boss20_after: { title: "The Bridge Falls", lines: [
    ["warlord", "Impossible... The mist... should have..."],
    ["hotaru", "My drones have been cleaning the air for days. Your poison stopped working on us."],
    ["shiden", "Past this bridge there is nothing but the fortress. And him."],
    ["miku", "Four more camps. Then it ends where it began."],
  ] },
  colossus: { title: "Iron Colossus", lines: [
    [null, "The ground shakes. Something enormous walks out of the old factory ruins, red eyes burning."],
    ["colossus", "TARGETS DETECTED. CLAN SIGNATURE: KUROGANE. ORDER: ERASE."],
    ["shiden", "A war machine from before the fall. The Violet Shadow woke it up to hunt us."],
    ["iwao", "It is made of iron. So is my will."],
    ["miku", "We don't need to beat it in one day. Hit it hard, pull back, and come back stronger."],
  ] },
  colossus_after: { title: "A Dent in the Armor", lines: [
    [null, "The Colossus stomps back into the ruins, sparks pouring from its cracked plating."],
    ["hotaru", "It's repairing itself. It will be back next week."],
    ["kagari", "So will we. Every week, a little stronger."],
  ] },
  shiden: { title: "Violet Lightning", lines: [
    [null, "Among the rubble, a figure in a violet cloak raises his hands."],
    ["shiden", "I don't want to fight. I... came to join your side."],
    ["miku", "That cloak. That lightning. You're one of the Violet Shadow's men!"],
    ["shiden", "I was. They call me Shiden. I know what happened that night, Miku. All of it."],
    ["kagari", "We don't have to trust him. But we need what he knows."],
    ["miku", "I'll be watching you, Shiden. One wrong move..."],
    ["shiden", "...and you kill me. I know. Maybe I deserve it."],
  ] },
  boss10: { title: "The Second Mask", lines: [
    ["shiden", "I know this camp well. The Crimson Mask's brother runs it. Stronger, crueler."],
    ["fang", "You killed my brother, Kurogane girl. I'll take your face for my wall."],
    ["iwao", "I'll stand in front."],
    ["hotaru", "And I've got your backs. Nobody falls today."],
    ["miku", "For Kurogane. Forward!"],
  ] },
  end12: { title: "To the North", lines: [
    [null, "The last camp of the Wastelands has fallen."],
    ["shiden", "The Violet Shadow's fortress lies north, beyond the Poison Valley."],
    ["miku", "Then we go north. My clan's story will either end there or begin again."],
    [null, "The road north begins in the Poison Valley... (Map → The Poison Valley)"],
  ] },
  valley13: { title: "The Poison Valley", lines: [
    [null, "Green mist crawls between dead trees. Somewhere in it, something growls."],
    ["shiden", "Breathe through your masks. This mist eats lungs."],
    ["hotaru", "My drones can filter it around us. For a while, anyway."],
    ["miku", "Then we move fast. The Violet Shadow is waiting at the end of this valley."],
  ] },
  boss20: { title: "The Venom Warlord", lines: [
    ["shiden", "The Venom Warlord guards the only bridge to the fortress."],
    ["iwao", "Then the bridge is ours."],
    ["kagari", "Poison burns too. Let's light the way open."],
  ] },
  boss24: { title: "The Violet Shadow", lines: [
    [null, "At the top of the black fortress, a figure in violet waits, lightning crawling over his blade."],
    ["violet", "So the last Kurogane finally comes home... to die where her clan did."],
    ["miku", "You burned my clan. Tonight I return the favor."],
    ["violet", "Shiden. Traitor. I will deal with you after her."],
    ["shiden", "Not this time. I finally chose the right side."],
    ["kagari", "Together, Miku. Like we swore."],
  ] },
  end24: { title: "Dawn", lines: [
    [null, "The Violet Shadow falls. For the first time in ten years, the mist begins to thin."],
    ["miku", "Kurogane... it's done. But I'm not the last anymore, am I?"],
    ["kagari", "You never were. You have us."],
    ["hotaru", "And a whole shelter waiting for us to come home."],
    [null, "To be continued..."],
  ] },
};
// scenes in the order they happen: [key, background, when it plays, who is on the card]
const SCENES = [["intro", "village", "Prologue", "miku"], ["iwao", "waste", "Camp 2", "iwao"], ["hotaru", "waste", "Camp 4", "hotaru"], ["boss5", "waste", "Camp 5", "boss"], ["boss5_after", "waste", "Camp 5", "miku"], ["shiden", "waste", "Camp 6", "shiden"],
  ["boss10", "waste", "Camp 10", "fang"], ["boss10_after", "waste", "Camp 10", "miku"], ["end12", "waste", "Camp 12", "kagari"], ["valley13", "valley", "Camp 13", "shiden"], ["boss15", "valley", "Camp 15", "warlord"], ["boss15_after", "valley", "Camp 15", "iwao"],
  ["boss20", "valley", "Camp 20", "warlord"], ["boss20_after", "valley", "Camp 20", "hotaru"], ["boss24", "arena", "Camp 24", "violet"], ["end24", "arena", "Camp 24", "miku"], ["colossus", "waste", "Weekly boss", "colossus"], ["colossus_after", "waste", "Weekly boss", "hotaru"]];
const STORY_PRE = { 5: "boss5", 10: "boss10", 13: "valley13", 15: "boss15", 20: "boss20", 24: "boss24" };                                        // savaştan önce
const STORY_POST = { 2: "iwao", 4: "hotaru", 5: "boss5_after", 6: "shiden", 10: "boss10_after", 12: "end12", 15: "boss15_after", 20: "boss20_after", 24: "end24" }; // ilk zaferden sonra

// team bonds: both heroes in the team get fx; with both Ki full, their ults fire together as a Link Ult (+20% damage)
const BONDS = [
  { a: "miku", b: "kagari", text: "Oath Bond: both get +10% attack", fx: { atk: 0.1 }, link: "Twin Oath Blaze" },
  { a: "miku", b: "hotaru", text: "Dawn Pact: Hotaru's healing +15%", fx: { heal: 0.15 }, link: "Dawn of the Clan" },
  { a: "kagari", b: "iwao", text: "Sworn Shield: both get +15% HP", fx: { hp: 0.15 }, link: "Mountain of Flame" },
  { a: "miku", b: "shiden", text: "Uneasy Truce: both get +8 speed", fx: { spd: 8 }, link: "Shadow and Storm" },
  { a: "shiden", b: "renji", text: "Storm Riders: both get +8% attack", fx: { atk: 0.08 }, link: "Thunder Gale" },
  { a: "kagari", b: "yuki", text: "Fire and Ice: both start with +30 Ki", fx: { ki: 30 }, link: "Frostfire" },
  { a: "iwao", b: "goro", text: "Iron Brothers: both get +10% HP and +5% attack", fx: { hp: 0.1, atk: 0.05 }, link: "Steel Avalanche" },
  { a: "hotaru", b: "yuki", text: "Quiet Light: both gain Ki 15% faster", fx: { kim: 0.15 }, link: "Snowlight" },
];
const bondOf = (a, b) => BONDS.find(x => x.a === a && x.b === b || x.a === b && x.b === a);
function bondFx(id, ids) {
  const fx = { atk: 0, hp: 0, spd: 0, ki: 0, kim: 0, heal: 0 };
  for (const b of BONDS) if (b.a === id && ids.has(b.b) || b.b === id && ids.has(b.a)) for (const k in b.fx) fx[k] += b.fx[k];
  return fx;
}

const BUILDINGS = {
  hq:       { name: "Command Center",  icon: "🏚️", cost: { scrap: 180, food: 100 },  time: 20 },
  scrap:    { name: "Scrap Workshop",  icon: "🔧", cost: { scrap: 60, food: 30 },    time: 6 },
  food:     { name: "Hydroponic Farm", icon: "🌱", cost: { scrap: 70 },              time: 6 },
  reactor:  { name: "Ki Reactor",      icon: "⚡", cost: { scrap: 130, food: 80 },   time: 10 },
  barracks: { name: "Barracks",        icon: "⛺", cost: { scrap: 100, food: 100 },  time: 8 },
  dojo:     { name: "Dojo",            icon: "⛩️", cost: { scrap: 130, food: 90 },   time: 10 },
  lab:      { name: "Laboratory",      icon: "🔬", cost: { scrap: 120, food: 100 },  time: 10 },
};
// Economy, tuned with araclar/ekonomi-bot.js (it plays the real game and its real battles day by day).
// Every price is base x level^power: cheap at first, then a little longer each level, and never out of reach.
// Income grows about level^1.6, so each level takes more hours of production than the last
const POW = { build: 3.2, hero: 4, troop: 2, tlv: 3, tech: 3.2, time: 2.75, techTime: 2.9 }, MAX_BUILD = 24 * 3600;
const nice = (v, d = 2) => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - d + 1)); return Math.round(v / p) * p; };   // keeps d significant digits
const costAt = (base, lv, pow) => { const c = {}; for (const r in base) c[r] = nice(base[r] * Math.pow(lv, pow), 3); return c; };
const buildCost = k => costAt(BUILDINGS[k].cost, S.b[k], POW.build);
const buildTime = k => Math.min(MAX_BUILD, 1.5 * BUILDINGS[k].time * Math.pow(S.b[k], POW.time));
const idleRate = lv => lv * Math.pow(1.06, lv - 1) * (1 + 0.03 * (S.stage - 1));   // every camp won adds 3%
// a reward worth this many hours of production, never below min: fixed amounts lose their value as the base grows
const worth = (r, hours, min) => Math.max(min, nice(prodRate[r]() * 3600 * hours));

const prodRate = { scrap: () => idleRate(S.b.scrap) * (1 + 0.1 * techLv("recycle")), food: () => 0.8 * idleRate(S.b.food) * (1 + 0.1 * techLv("hydro")),
  crystal: () => (4 + 0.5 * S.b.reactor) / 3600 * (1 + 0.1 * techLv("refine")) };
const upkeep = () => 0.15 * prodRate.food() * troopTotal() / troopCap();   // a full army eats 15% of the farm
const netRate = r => prodRate[r]() - (r === "food" ? upkeep() : 0);
const hungry = () => S.res.food <= 0 && troopTotal() > 0;
const troopCap = () => 20 + 15 * (S.b.barracks - 1);
const trainSpeed = () => (1 + 0.25 * (S.b.barracks - 1)) * (1 + 0.15 * techLv("drill"));
const TRAIN_TIME = 6;   // seconds per troop
const heroCap = () => 5 * S.b.dojo;

// Asker türleri (karşı sınıf üçgeni: Kılıççı > Nişancı > Muhafız > Kılıççı)
const TROOPS = {
  sword:  { name: "Swordsman", icon: "🗡️", kind: "troop",       hp: 40, dmg: 0.8,  cost: { food: 8, scrap: 4 },   desc: "Backs your heroes: +0.5% hero attack each." },
  gun:    { name: "Gunner", icon: "🎯", kind: "troopGun",    hp: 28, dmg: 0.9,  cost: { food: 6, scrap: 8 },   desc: "Backs your heroes: +1% Ki gain each." },
  shield: { name: "Guardian", icon: "🛡️", kind: "troopShield", hp: 65, dmg: 0.55, cost: { food: 10, scrap: 10 }, desc: "Backs your heroes: +0.8% hero HP each." },
};
const tMul = ty => 1 + 0.15 * ((S.tlv[ty] || 1) - 1);   // troop level bonus to hp and damage
const tlvCost = ty => costAt({ scrap: 120, food: 90 }, S.tlv[ty] || 1, POW.tlv);
const troopCost = (ty, n) => { const c = {}; for (const r in TROOPS[ty].cost) c[r] = nice(TROOPS[ty].cost[r] * Math.pow(S.b.barracks, POW.troop)) * n; return c; };
const healCost = n => ({ food: nice(3 * Math.pow(S.b.barracks, POW.troop)) * n });
const healable = () => Math.max(0, Math.min(Object.values(S.wounded).reduce((a, b) => a + b, 0), troopCap() - troopTotal() - (S.train ? S.train.n : 0)));
const troopTotal = (t = S.troops) => Object.values(t).reduce((a, b) => a + b, 0);
const troopTxt = (t = S.troops) => Object.keys(TROOPS).filter(k => t[k]).map(k => `${TROOPS[k].icon}${t[k]}`).join(" ") || "no troops";

// Araştırma ağacı (Laboratuvar)
const TECH = {
  recycle:    { name: "Scrap Recycling", icon: "🔩", eff: l => `Scrap production +${10 * l}%` },
  hydro:      { name: "Hydroponic Yield",    icon: "🥫", eff: l => `Food production +${10 * l}%` },
  refine:     { name: "Ki Refinery",       icon: "💠", eff: l => `Ki crystal production +${10 * l}%`, req: ["recycle", 2] },
  blades:     { name: "Sharp Blades",     icon: "🗡️", eff: l => `Troop attack +${8 * l}%` },
  armor:      { name: "Reinforced Armor",      icon: "🛡️", eff: l => `Troop HP +${8 * l}%` },
  drill:      { name: "Rapid Drills",         icon: "⏩", eff: l => `Training speed +${15 * l}%`, req: ["blades", 1] },
  kiflow:     { name: "Ki Flow",            icon: "⚡", eff: l => `Hero Ki gain +${5 * l}%` },
  discipline: { name: "Ninja Discipline",     icon: "🥷", eff: l => `Hero attack +${4 * l}%`, req: ["kiflow", 1] },
  body:       { name: "Body of Steel",         icon: "❤️", eff: l => `Hero HP +${5 * l}%`, req: ["kiflow", 1] },
};
const techLv = k => (S.research && S.research[k]) || 0;
const techMax = () => Math.min(10, S.b.lab);
const techCost = k => ({ ...costAt({ scrap: 300, food: 240 }, techLv(k) + 1, POW.tech), crystal: 8 * (techLv(k) + 1) });
const techTime = k => 35 * Math.pow(techLv(k) + 1, POW.techTime);

// Speed-ups: minutes off a running upgrade, research or training. Crystals finish it at once: 1 per minute left
const BOOSTS = [5, 30, 120], boostName = m => m < 60 ? m + "m" : m / 60 + "h";
const finishCost = sec => Math.max(1, Math.ceil(sec / 60));
const boostTxt = o => Object.keys(o).map(m => `⏱ ${o[m]} x ${boostName(m)} speed-up`).join(" · ");
function giveBoost(o) { for (const m in o) S.boost[m] = (S.boost[m] || 0) + o[m]; return boostTxt(o); }
const loginBoost = day => (day + 1) % 7 ? { 5: 2 } : { 120: 1 };   // day counts from 0

// Yıldızlar
const STAR_SHARDS = [10, 20, 40, 80];
// ability levels: Basic, Special, Ultimate. Each level adds damage; the cap rises with stars
const AB_NAMES = ["Basic", "Special", "Ultimate"], AB_STEP = [0.08, 0.1, 0.1], abMax = stars => Math.min(7, stars + 2);
// a quarter of the hero's next level per ability level, so it keeps pace with the economy
const abCost = (id, lv) => ({ scrap: nice(heroLvCost(id).scrap * 0.25 * lv, 3), crystal: 6 * lv });
// every camp drops shards of one hero (farm the camp of the hero you want); unowned heroes join at UNLOCK_SHARDS
const UNLOCK_SHARDS = 20, campShard = n => ["miku", "kagari", "iwao", "hotaru", "shiden", "renji", "yuki", "goro"][(n * 5) % 8];
const starCost = st => ({ crystal: [60, 120, 240, 480][st - 1] });
const starTxt = n => "★".repeat(n) + "☆".repeat(5 - n);

// Arena
const RIVAL_CLANS = ["Black Fox Clan", "Rust Gears", "Night Ravens", "Ash Knights", "Neon Serpents", "Iron Lotus", "Silent Avalanche", "Crimson Mist"];
const league = r => r < 1100 ? ["Bronze", "🥉"] : r < 1300 ? ["Silver", "🥈"] : r < 1600 ? ["Gold", "🥇"] : ["Diamond", "💎"];
const ARENA_UNLOCK = 3, ARENA_CRYSTAL = 15;
// daily league payout, claimed once a day from the arena
const LEAGUE_PAY = { Bronze: [20, 1], Silver: [40, 2], Gold: [70, 3], Diamond: [120, 5] };

// ---- Etkinlikler: giriş ödülü, başarımlar, haftalık boss ----
// 28-day calendar: each week pays more, every 7th day is a big one (day 28 is the jackpot)
const LOGIN = [0, 1, 2, 3].flatMap(w => [{ crystal: 30 + 10 * w }, { get scrap() { return worth("scrap", w + 1, 500 * (w + 1)); } }, { shards: 5 + w }, { get food() { return worth("food", w + 1, 500 * (w + 1)); } }, { crystal: 60 + 20 * w }, { item: 1 },
  [{ crystal: 150 }, { crystal: 150, shards: 15 }, { crystal: 200, item: 1 }, { crystal: 400, shards: 30, item: 1 }][w]]);
const loginTxt = r => [costTxt(Object.fromEntries(Object.entries(r).filter(([k]) => RES[k]))), r.shards ? `⭐ ${r.shards} hero shards` : "", r.item ? "🎁 Rare+ gear" : ""].filter(Boolean).join(" + ");
const loginReady = () => S.login.last !== new Date().toDateString();
const ACH = [
  { k: "camp5",  text: "Clear Camp 5",            v: () => S.stage - 1, n: 5,  rw: 50 },
  { k: "camp12", text: "Clear the Wastelands",    v: () => S.stage - 1, n: 12, rw: 150 },
  { k: "camp24", text: "Defeat the Violet Shadow", v: () => S.stage - 1, n: 24, rw: 500 },
  { k: "win50",  text: "Win 50 battles",          v: () => S.stats.wins, n: 50, rw: 100 },
  { k: "ult100", text: "Use 100 ults",            v: () => S.stats.ults, n: 100, rw: 100 },
  { k: "arena10", text: "Win 10 arena battles",   v: () => S.arena.wins, n: 10, rw: 100 },
  { k: "hero5",  text: "Gather 5 heroes",         v: () => Object.keys(S.heroes).length, n: 5, rw: 80 },
  { k: "hero8",  text: "Gather all 8 heroes",     v: () => Object.keys(S.heroes).length, n: 8, rw: 300 },
  { k: "hq8",    text: "Command Center level 8",  v: () => S.b.hq, n: 8, rw: 120 },
  { k: "sum30",  text: "Summon 30 times",         v: () => S.summon.total, n: 30, rw: 100 },
  { k: "star3",  text: "Raise a hero to ★3",      v: () => Math.max(...Object.values(S.heroes).map(h => h.stars || 1)), n: 3, rw: 80 },
];
const achReady = () => ACH.filter(a => !S.ach[a.k] && a.v() >= a.n).length;
const weekKey = () => { const d = new Date(), j = new Date(d.getFullYear(), 0, 1); return d.getFullYear() + "-" + Math.ceil(((d - j) / 864e5 + j.getDay() + 1) / 7); };
function wbossCheck() {
  const w = S.wboss, wk = weekKey(), today = new Date().toDateString();
  if (w.week !== wk) Object.assign(w, { week: wk, dmg: 0, prog: 0, best: 0, claimed: {} });
  if (w.date !== today) { w.date = today; w.tries = 2; }
}
// weekly boss scales to your full team (best TEAM_MAX heroes + troop bonus), so it is beatable at any point of the game.
// progress is counted in "Colossus HPs" dealt this week: 1.0 = one full Colossus destroyed
const WB_TIERS = [{ prog: 0.5, rw: { crystal: 40 } }, { prog: 1, rw: { crystal: 80 }, shards: 5 }, { prog: 3, rw: { crystal: 150 }, shards: 10 }, { prog: 6, rw: { crystal: 300 }, shards: 20 }];
const WB_K = { hp: 10, atk: 0.07 };   // simulated: a good full-team fight takes 90-100% of its HP, kills it roughly half the time
function colossusStats() {
  const top = Object.keys(S.heroes).map(heroStats).sort((a, b) => unitPower(b.hp, b.atk) - unitPower(a.hp, a.atk)).slice(0, TEAM_MAX), tb = troopBonus(S.troops, true);
  const A = top.reduce((s, h) => s + h.atk, 0) * (1 + tb.atk), H = top.reduce((s, h) => s + h.hp, 0) * (1 + tb.hp);
  return { hp: Math.round(A * WB_K.hp), atk: Math.round(H * WB_K.atk) };
}

// Ki Tapınağı (çağırma)
const SUMMON_COST = 60, SUMMON10_COST = 540, PITY = 30;
const freeSummon = () => S.summon.free !== new Date().toDateString();
function summonOnce() {
  S.summon.pity++; S.summon.total++;
  const r = Math.random();
  if (r < 0.04 || S.summon.pity >= PITY) {
    S.summon.pity = 0;
    const id = rnd(SUMMON_HEROES);
    if (!S.heroes[id]) { S.heroes[id] = { lv: 1, eq: {}, stars: 1, shards: 0 }; if (S.team.length < TEAM_MAX) S.team.push(id); return { hero: id, isNew: true }; }
    S.heroes[id].shards += 25; return { hero: id, n: 25 };
  }
  if (r < 0.30) { const id = rnd(Object.keys(S.heroes)); S.heroes[id].shards += 3; return { hero: id, n: 3 }; }
  if (r < 0.60) { const it = dropItem(Math.max(1, S.stage - 1), 0.15); return { item: it }; }
  const k = rnd(["scrap", "food", "crystal"]), amt = k === "crystal" ? 15 : worth(k, 0.5, 250);
  S.res[k] += amt; return { res: k, n: amt };
}
function summonHtml(results) {
  const buy = `<div class="hact"><button class="b alt" data-act="summon" data-arg="1" ${needAttr({ crystal: SUMMON_COST })}>Summon x1<br>💠${SUMMON_COST}</button>
    <button class="b" data-act="summon" data-arg="10" ${needAttr({ crystal: SUMMON10_COST })}>Summon x10<br>💠${SUMMON10_COST}</button></div>`;
  if (results) {
    const star = results.find(x => x.isNew);
    const card = (x, i) => { const [pic, name, sub, col] = x.item ? [SLOTS[x.item.slot].icon, x.item.name, RARITY[x.item.rarity].name, RARITY[x.item.rarity].color]
      : x.hero ? [`<img src="${ART.portrait(x.hero)}" alt="">`, HEROES[x.hero].name, x.isNew ? "New hero" : `Shards x${x.n}`, x.isNew || x.n > 3 ? "#f1d28a" : "#b08cff"] : [RES[x.res].icon, RES[x.res].name, "+" + fmt(x.n), "#8b93a7"];
      return `<div class="scard" style="--c:${col};animation-delay:${(star ? 0.7 : 0.25) + i * 0.09}s"><div>${pic}</div><b>${name}</b><small>${sub}</small></div>`; };
    return `<div class="sm open">${star ? `<div class="snew"><img src="art/${star.hero}-big.webp" alt=""><div><small>New hero</small><b>${HEROES[star.hero].name}</b></div></div>` : ""}
      <div class="sgrid ${results.length > 1 ? "" : "one"}">${results.map(card).join("")}</div><div class="sfoot">${buy}<button class="b alt full" style="margin-top:8px" data-act="shrine">Done</button></div></div>`;
  }
  return `<div class="sm"><div class="stitle"><b>Ki Shrine</b><small>Call wandering ninjas to your clan</small></div>
    <div class="sfoot"><div class="spool">${SUMMON_HEROES.map(id => `<div class="${S.heroes[id] ? "" : "un"}">${avatar(id, 56)}<small>${S.heroes[id] ? HEROES[id].name : "???"}</small></div>`).join("")}</div>
    <div class="row"><small>Hero chance 4%</small><small style="margin-left:auto">Guaranteed in ${PITY - S.summon.pity}</small></div><div class="bar"><div class="fill" style="width:${S.summon.pity / PITY * 100}%"></div></div>
    ${freeSummon() ? `<button class="b teal full" style="margin-top:12px" data-act="summon" data-arg="free">Free daily summon</button>` : ""}${buy}</div></div>`;
}

const ENEMIES = {
  raider: { name: "Raider", hp: 80, atk: 10 }, dog: { name: "Mutant Hound", hp: 60, atk: 14 }, robot: { name: "Rusted Robot", hp: 130, atk: 9 },
  sniper: { name: "Sniper", hp: 55, atk: 18 }, boss: { name: "Crimson Mask", hp: 320, atk: 20 },
  toxic: { name: "Toxic Mutant", hp: 150, atk: 14 }, shade: { name: "Shadow Ninja", hp: 70, atk: 20 }, warlord: { name: "Venom Warlord", hp: 360, atk: 24 },
  violet: { name: "Violet Shadow", hp: 600, atk: 30 },
};
// what some enemies do besides hitting (shown on the camp sheet)
const ETRAIT = { toxic: "poisons on hit", shade: "may silence a hero (no ult)", violet: "big attack silences your team", warlord: "big attack burns", boss: "enrages below half HP" };
// Savaş hareket ayarları: menzil (px), hız (px/sn), saldırı aralığı (sn)
const COMBAT = {
  miku: { range: 42, speed: 85, int: 0.9 }, kagari: { range: 140, speed: 70, int: 1.1, proj: "fire" }, iwao: { range: 44, speed: 60, int: 1.3 },
  renji: { range: 42, speed: 100, int: 0.75 }, yuki: { range: 160, speed: 70, int: 1.2, proj: "ice" }, goro: { range: 44, speed: 65, int: 1.1 },
  hotaru: { range: 150, speed: 70, int: 1.2, proj: "light" }, shiden: { range: 120, speed: 85, int: 0.9, proj: "kunai" }, troop: { range: 36, speed: 80, int: 1.0 },
  troopGun: { range: 150, speed: 70, int: 1.2, proj: "bullet" }, troopShield: { range: 34, speed: 58, int: 1.3 },
  raider: { range: 40, speed: 70, int: 1.2 }, dog: { range: 38, speed: 100, int: 0.9 }, robot: { range: 46, speed: 45, int: 1.5 },
  sniper: { range: 190, speed: 55, int: 1.6, proj: "bullet" }, boss: { range: 60, speed: 55, int: 1.4 },
  toxic: { range: 44, speed: 55, int: 1.4 }, shade: { range: 140, speed: 85, int: 1.0, proj: "kunai" }, warlord: { range: 60, speed: 55, int: 1.3 },
  violet: { range: 50, speed: 80, int: 0.9 }, colossus: { range: 80, speed: 28, int: 1.5 },
};
const STAGE_COUNT = 24;
// stamina: camp fights cost it, it refills over time (rewards may push it past the max)
const EN_MAX = 60, EN_REGEN = 300, EN_BUY = { gain: 30, cost: 40, perDay: 2 };
const isBossCamp = n => n % 5 === 0 || n === STAGE_COUNT;
const enCost = n => isBossCamp(n) ? 10 : 6;
function energy() {
  const now = Date.now();
  if (S.en.v >= EN_MAX) S.en.t = now;
  else { const g = Math.floor((now - S.en.t) / (EN_REGEN * 1000)); if (g > 0) { S.en.v = Math.min(EN_MAX, S.en.v + g); S.en.t = S.en.v >= EN_MAX ? now : S.en.t + g * EN_REGEN * 1000; } }
  return S.en.v;
}
const enNext = () => S.en.v >= EN_MAX ? 0 : Math.max(0, EN_REGEN - (Date.now() - S.en.t) / 1000);
function addEnergy(n) { energy(); S.en.v += n; }
// camp stars: 1 = win, 2 = at most one hero falls, 3 = win within STAR_ROUNDS rounds
// (normal camps hit 30% harder; simulated: ~90% wins at hero level = camp, most camps lost 2 levels below)
const STAR_ROUNDS = 15, STAR_CHEST = [{ need: 12, rw: { crystal: 40 }, shards: 3 }, { need: 24, rw: { crystal: 80 }, shards: 6 }, { need: 36, rw: { crystal: 150 }, shards: 12 }];
const campStars = k => "★".repeat(k) + "☆".repeat(3 - k);
// endless tower: opens after Camp 10, climbs from camp-5 strength, +5% per floor past the last camp, resets every week
const TOWER_UNLOCK = 10;
const towerCamp = f => { const c = Math.min(STAGE_COUNT, f + 4); return f % 5 ? c : Math.min(STAGE_COUNT, Math.ceil(c / 5) * 5); };
const towerMul = f => Math.pow(1.05, Math.max(0, f + 4 - STAGE_COUNT));
const towerCost = f => f % 5 ? 6 : 10;
const towerReward = f => ({ crystal: f % 5 ? 8 : 40, ...(f % 2 ? { scrap: worth("scrap", f % 5 ? 0.15 : 0.5, 200) } : { food: worth("food", f % 5 ? 0.15 : 0.5, 160) }) });
function towerEnemies(f) { const m = towerMul(f); return stageEnemies(towerCamp(f)).map(e => Object.assign({}, e, { hp: Math.round(e.hp * m), atk: Math.round(e.atk * m) })); }
function towerCheck() { const t = S.tower, wk = weekKey(); if (t.week !== wk) Object.assign(t, { week: wk, floor: 0 }); }
// weekend events (Fri-Sun), a different one each week
const EVENTS = [
  { k: "harvest", name: "Harvest Festival", icon: "🌾", text: "Camp and dungeon rewards x2" },
  { k: "kistorm", name: "Ki Storm", icon: "🌀", text: "Heroes gain Ki 50% faster in every battle" },
  { k: "crystal", name: "Crystal Rain", icon: "💠", text: "+50% Ki crystals from camps, dungeons, the tower and the expedition" },
];
const evOfWeek = () => EVENTS[Math.floor((Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) + 3) / 7) % EVENTS.length];   // weeks start on Monday
const eventNow = () => [5, 6, 0].includes(new Date().getDay()) ? evOfWeek() : null;
function evBoost(rw, camp) {   // camp: camp/dungeon rewards (Harvest doubles those only)
  const ev = eventNow(), o = Object.assign({}, rw); if (!ev) return o;
  for (const r in o) { if (ev.k === "harvest" && camp) o[r] *= 2; if (ev.k === "crystal" && r === "crystal") o[r] = Math.round(o[r] * 1.5); }
  return o;
}
// expedition: 10 battles in a row, HP carries over (fallen heroes get up with 10% after a win), pick 1 of 3 boons after each win. 1 run a day
const EXP_UNLOCK = 6, EXP_FLOORS = 10;
const BOONS = {
  atk: { name: "Sharpened Blades", text: "+15% attack" }, hp: { name: "Iron Skin", text: "+20% max HP" },
  ki: { name: "Ki Overflow", text: "Start every battle with +35 Ki" }, spd: { name: "Swift Feet", text: "+12 speed" },
  burn: { name: "Ember Edge", text: "Your basic attacks burn" }, vamp: { name: "Blood Pact", text: "Basic attacks heal 12% of the damage" },
  brk: { name: "Breaker", text: "Double toughness damage" }, ambush: { name: "Ambush", text: "Enemies start every battle Broken" },
  rest: { name: "Field Rations", text: "Heal the team 50% now" },
};
// floor 1 is 6 camps below your next camp, floor 10 is 3 above it; floors 5 and 10 are boss camps; every floor adds +6% on top, past the last camp +12% more a floor
const expRaw = f => Math.max(1, S.stage - 7 + f);
function expEnemies(f) {
  const raw = expRaw(f), n = f % 5 ? Math.min(STAGE_COUNT, raw) : raw >= STAGE_COUNT ? STAGE_COUNT : Math.max(5, Math.floor(raw / 5) * 5), m = Math.pow(1.12, Math.max(0, raw - STAGE_COUNT)) * (1 + 0.06 * f);
  return stageEnemies(n).map(e => Object.assign({}, e, { hp: Math.round(e.hp * m), atk: Math.round(e.atk * m) }));
}
const expReward = f => evBoost({ crystal: 10 * f, scrap: worth("scrap", 0.15 * f, 100 * f), food: worth("food", 0.15 * f, 80 * f) }, false);
function expCheck() { const e = S.exp, today = new Date().toDateString(); if (e.date !== today) Object.assign(e, { date: today, runs: 1 }); }
// weekday dungeons: one resource per day (all three on Sunday), 3 runs a day, 3 difficulty levels
const DUNGEONS = [
  { k: "scrap", name: "Scrapyard Vault", bg: "waste", days: [1, 4, 0], rw: l => ({ scrap: worth("scrap", 0.5 + 0.25 * l, [600, 1600, 4000][l]) }) },
  { k: "food", name: "Ration Depot", bg: "village", days: [2, 5, 0], rw: l => ({ food: worth("food", 0.5 + 0.25 * l, [600, 1600, 4000][l]) }) },
  { k: "ki", name: "Ki Spring", bg: "shrine", days: [3, 6, 0], rw: l => ({ crystal: [20, 40, 70][l] }), shards: [1, 2, 4] },
];
const DNG_CAMP = [5, 10, 20], DNG_RUNS = 3;
const dngOpen = d => S.test || DUNGEONS[d].days.includes(new Date().getDay());
const dngRuns = () => (dailyCheck(), DNG_RUNS - (S.daily.dng || 0));
const regionStars = r => REGIONS[r].pos.reduce((a, _, i) => a + (S.stars[REGIONS[r].from + i] || 0), 0);
const STAGE_POS = [[22,92],[55,86],[80,76],[52,67],[20,60],[34,48],[70,46],[86,34],[58,27],[26,22],[42,12],[74,7]];
const STAGE_POS2 = [[78,92],[45,87],[18,77],[40,68],[76,62],[62,50],[28,47],[14,35],[42,29],[74,24],[56,13],[26,7]];
const REGIONS = [{ name: "The Wastelands", from: 1, pos: STAGE_POS, note: "Attack the red camps, send heroes to gather from the green spots." },
                 { name: "The Poison Valley", from: 13, pos: STAGE_POS2, note: "Toxic mist, mutants and the Violet Shadow's ninjas. His fortress waits at the end." }];
const GATHER_TIME = 120, MAX_OFFLINE = 8 * 3600, SAVE_KEY = "sonKlan.v1";

