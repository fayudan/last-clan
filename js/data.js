// =====================================================================
//  OYUN VERİLERİ
// =====================================================================
// the game's clock is the server's: the phone's own clock can be set forward. Until the server has answered no day turns and nothing is produced.
// performance.now() cannot be changed by the player; it may stop while the phone sleeps, so every answer of the server sets the clock again
const TIME = { base: null, at: 0, local: /^(localhost|127\.0\.0\.1|)$/.test(location.hostname) };
const setTime = t => { TIME.base = t; TIME.at = performance.now(); }, timeKnown = () => TIME.base !== null || TIME.local;
const gameNow = () => TIME.base === null ? Date.now() : TIME.base + performance.now() - TIME.at, gameDate = () => new Date(gameNow()), dayKey = () => gameDate().toDateString();
// a day only turns forward, so changing the time zone back and forth gives nothing; a date far ahead came from a wrong phone clock
const dayTurned = last => { const d = (Date.parse(dayKey()) - Date.parse(last)) / 864e5; return timeKnown() && !(d <= 0.5 && d > -2); };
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
const TEAM_MAX = 4;
// ---- Team styles ---- two heroes of a style open it, three make it stronger (v)
const STYLES = {
  hunter: { name: "Hunters", ids: ["miku", "renji", "shiden"], v: [0.15, 0.25], txt: x => `+${x}% damage to enemies below half HP` },
  blaze: { name: "Wildfire", ids: ["kagari", "renji", "hotaru"], v: [0.5, 1], txt: x => `Burns deal ${x}% more damage` },
  storm: { name: "Storm", ids: ["yuki", "shiden", "goro"], v: [0.15, 0.25], txt: x => `+${x}% damage to Broken, stunned and frozen enemies` },
  wall: { name: "Bulwark", ids: ["iwao", "goro", "hotaru"], v: [0.12, 0.3], txt: x => `Starts with a barrier worth ${x}% of max HP, +${Math.round(x * 2 / 3)}% attack` },
};
const styleN = (k, ids) => STYLES[k].ids.filter(i => ids.includes(i)).length, styleTxt = (k, n) => STYLES[k].txt(Math.round(STYLES[k].v[n > 2 ? 1 : 0] * 100));
const stylesOf = ids => Object.fromEntries(Object.keys(STYLES).map(k => [k, styleN(k, ids)]).filter(([, n]) => n > 1).map(([k, n]) => [k, STYLES[k].v[n > 2 ? 1 : 0]]));
const SUMMON_HEROES = ["renji", "yuki", "goro"];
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

// ---- Gear sets ---- every item belongs to one. Two pieces on a hero open the first bonus, three the second as well
const SETS = {
  gale:   { name: "Gale",   col: "#8dffa8", t2: "+8 speed", t3: "Takes the first turn much sooner" },
  ember:  { name: "Ember",  col: "#ff8a4a", t2: "Burns deal 35% more damage", t3: "Basic attacks burn" },
  claw:   { name: "Claw",   col: "#ff6f7d", t2: "+12% critical chance", t3: "+40% critical damage" },
  hammer: { name: "Hammer", col: "#ffd76a", t2: "+20% damage to Broken enemies", t3: "Hits take 1 more toughness" },
  blood:  { name: "Blood",  col: "#e05a7a", t2: "Heals 8% of the damage dealt", t3: "Twice as much below half HP" },
  peak:   { name: "Peak",   col: "#8fb8ff", t2: "+12% HP", t3: "Starts with a barrier worth 12% of max HP" },
};
// extra stats rolled on an item: rare 1, epic 2, legendary 3. The number is the best roll, the worst is 60% of it
const SUBS = { atk: [6, "% attack"], hp: [8, "% HP"], spd: [5, " speed"], crit: [6, "% critical chance"], cdmg: [12, "% critical damage"], ki: [8, "% Ki gain"] };
const CRIT = 0.5;   // a critical hit deals this much more
// ---- Artifacts ---- one per hero, found in Summon. A copy of an owned one raises it: level l needs l more copies, up to ART_MAX.
// `of`: only this hero can wear it. v = effect at level 1 and what each level adds. Every artifact also gives ART_BASE HP and attack per level
const ART_MAX = 5, ART_BASE = 0.01, ART_CHANCE = 0.1, ART_PITY = 10, ART_SPARE = 30;
const ARTS = {
  miku: { of: "miku", name: "Broken Heirloom", v: [0.04, 0.01], txt: x => `Below half HP, Miku takes ${x}% less damage`, lore: "Her father's blade. It snapped the night the gate stood open." },
  kagari: { of: "kagari", name: "Phoenix Fan", v: [0.1, 0.03], txt: x => `Kagari deals ${x}% more damage to burning enemies`, lore: "An Akagane heirloom that is always warm." },
  iwao: { of: "iwao", name: "Cracked Bastion", v: [0.2, 0.05], txt: x => `Iwao returns ${x}% of the damage he takes`, lore: "It broke once. He did not." },
  hotaru: { of: "hotaru", name: "Firefly Lantern", v: [8, 2], txt: x => `Allies healed by Hotaru also gain ${x} Ki`, lore: "Her first drone still sleeps inside." },
  shiden: { of: "shiden", name: "Traitor's Kunai", v: [0.2, 0.05], txt: x => `Shiden deals ${x}% more damage to stunned and frozen enemies`, lore: "Forged by the Violet Shadow, turned against him." },
  renji: { of: "renji", name: "Wayfarer's Chime", v: [0.4, 0.1], txt: x => `Every 2nd basic attack of Renji strikes again for ${x}% damage`, lore: "It rings just before the wind turns." },
  yuki: { of: "yuki", name: "Frozen Blossom", v: [0.15, 0.04], txt: x => `While Yuki stands, frozen enemies shatter for ${x}% more damage`, lore: "The last flower of her village. It never melts." },
  goro: { of: "goro", name: "Backup Rocket Arm", v: [0.2, 0.05], txt: x => `Once per battle Goro gets back up with ${x}% HP`, lore: "Always carry a spare." },
  oni: { name: "Oni Mask", v: [0.04, 0.01], txt: x => `+${x}% attack`, lore: "It grins wider before a fight." },
  jade: { name: "Jade Shell", v: [0.05, 0.0125], txt: x => `+${x}% HP`, lore: "Older than the Great Collapse." },
  orb: { name: "Dragon Orb", v: [0.08, 0.02], txt: x => `+${x}% Ki gain`, lore: "The dragon has not let go yet." },
  tabi: { name: "Winged Tabi", v: [3, 1], txt: x => `+${x} speed`, lore: "No one heard them coming." },
  blood: { name: "Blood Vial", v: [0.1, 0.025], txt: x => `Heals the wearer for ${x}% of the damage dealt`, lore: "Best not to ask whose." },
  ward: { name: "Paper Ward", v: [0.06, 0.015], txt: x => `Starts each battle with a barrier worth ${x}% of max HP`, lore: "Written in a hand nobody knows." },
};
const artVal = (k, lv) => ARTS[k].v[0] + ARTS[k].v[1] * (lv - 1), artTxt = (k, lv) => { const v = artVal(k, lv); return ARTS[k].txt(+(v < 2 ? v * 100 : v).toFixed(1)); };
const artFits = (k, id) => !ARTS[k].of || ARTS[k].of === id;
// a hero's stats with an artifact [key, level] on
function withArt(st, a) {
  if (!a) return st; const [k, lv] = a, b = ART_BASE * lv, v = artVal(k, lv);
  return { ...st, hp: Math.round(st.hp * (1 + b + (k === "jade" ? v : 0))), atk: Math.round(st.atk * (1 + b + (k === "oni" ? v : 0)) * 10) / 10, ki: (st.ki || 0) + (k === "orb" ? v * 100 : 0), art: a };
}

// ---- Günlük görevler ----
const QUESTS = [
  { k: "win",    text: "Win 3 battles",                  n: 3,  rw: { crystal: 15 } },
  { k: "build",  text: "Start 1 building upgrade",      n: 1,  get rw() { return { scrap: worth("scrap", 0.5, 150) }; } },
  { k: "train",  text: "Train 20 troops",                  n: 20, get rw() { return { food: worth("food", 0.5, 150) }; } },
  { k: "lvl",    text: "Level up a hero",     n: 1,  rw: { crystal: 10 } },
  { k: "gather", text: "Gather resources twice on the map",    n: 2,  get rw() { return { scrap: worth("scrap", 0.5, 100), food: worth("food", 0.5, 100) }; } },
  { k: "ult",    text: "Use 3 ults in battle",          n: 3,  rw: { crystal: 10 } },
];

// ---- Hikâye ---- (konuşan: kahraman adı, düşman ya da null = anlatıcı)
// The secret: the Kurogane seal is the lock on the Ashen Emperor's tomb. The Violet Shadow is Takeru, Miku's older brother: the seal chose her as heir,
// so he opened the clan's gate to the Emperor's men. He is captured at Camp 24 and closes the tomb from inside at Camp 48.
const SPEAKERS = { boss: "Crimson Mask", fang: "Scarlet Fang", warlord: "Venom Warlord", violet: "Violet Shadow", colossus: "Iron Colossus", takeru: "Takeru", oni: "White Oni", mirror: "Miku's Shadow", emperor: "Ashen Emperor" };
const STORY = {
  intro: { title: "Ash and Pride", lines: [
    [null, "Ten years after the Great Collapse. The cities are ash, the sky the color of rust."],
    ["miku", "The Kurogane Clan... Once, anyone in these lands trembled at our name."],
    ["miku", "Then one night the gate stood open, and everyone I loved burned. My parents. My brother Takeru."],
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
    ["iwao", "I held the bridge so you could run, my lord. They needed forty men to take me."],
    ["miku", "So this giant is your bodyguard. Not much of a talker, is he?"],
    ["iwao", "Words make no shield, daughter of Kurogane. I do."],
    ["miku", "Hm. I like that. Welcome, big guy."],
  ] },
  hotaru: { title: "Lights in the Dark", lines: [
    [null, "Hundreds of tiny lights appear in the dark. Fireflies... or drones?"],
    ["hotaru", "Wait! You have wounded. I can help."],
    ["miku", "Who are you? How did you survive out here alone?"],
    ["hotaru", "Hotaru. My drones close wounds, and I look after myself. The rest is a long story."],
    ["hotaru", "You're Miku, aren't you? The last ninja of Kurogane. I've heard yours."],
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
  boss5_after: { title: "The Open Gate", lines: [
    ["boss", "Heh... You think we broke in that night? Nobody can break the Kurogane gate."],
    ["miku", "What are you saying?"],
    ["boss", "It was open, girl. Someone opened it for us... from the inside. Ask... the Violet Shadow..."],
    [null, "The Crimson Mask breathed his last. He left a name to hunt, and a question that would not let Miku sleep."],
  ] },
  shiden: { title: "Violet Lightning", lines: [
    [null, "Among the rubble, a figure in a violet cloak raises his hands."],
    ["shiden", "I don't want to fight. I... came to join your side."],
    ["miku", "That cloak. That lightning. You're one of the Violet Shadow's men!"],
    ["shiden", "I was. They call me Shiden. I know what happened that night, Miku."],
    ["miku", "Then tell me who opened the gate."],
    ["shiden", "If I say it now, you won't believe me, and you'll kill me. Let me earn it first."],
    ["kagari", "We don't have to trust him. But we need what he knows."],
    ["miku", "I'll be watching you, Shiden. One wrong move..."],
    ["shiden", "...and you kill me. I know. Maybe I deserve it."],
  ] },
  goro8: { title: "Scrap King", lines: [
    [null, "Behind the camp, a mountain of scrap. On top of it, a man is shouting at a karakuri guard."],
    ["goro", "That arm is MINE! I built it, you walking toaster!"],
    [null, "One rocket punch later, the guard is part of the mountain."],
    ["goro", "Oh. An audience. Name's Goro. If it has bolts, I can fix it or break it."],
    ["iwao", "Loud."],
    ["goro", "Big! I like you too. Look, these walking puppets? Not raider work. Every plate has an old imperial stamp."],
    ["kagari", "Imperial? There hasn't been an empire here for three hundred years."],
    ["goro", "Tell that to the puppet. Light the Summon shrine if you need me. I'll hear it. I hear everything over my own voice."],
  ] },
  boss10: { title: "The Second Mask", lines: [
    ["shiden", "I know this camp well. The Crimson Mask's brother runs it. Stronger, crueler."],
    ["fang", "You killed my brother, Kurogane girl. I'll take your face for my wall."],
    ["iwao", "I'll stand in front."],
    ["hotaru", "And I've got your backs. Nobody falls today."],
    ["miku", "For Kurogane. Forward!"],
  ] },
  boss10_after: { title: "Ash and Iron", lines: [
    ["fang", "At least I fought for my brother. Would yours... do the same?"],
    ["miku", "My brother died that night."],
    ["fang", "Hah... hahaha... Is that what he told you?"],
    [null, "Scarlet Fang says nothing more. Shiden looks away, and only Hotaru notices."],
    ["miku", "Every one of them dies laughing at me. Let's move. Two camps left in the Wastelands."],
  ] },
  end12: { title: "To the North", lines: [
    [null, "The last camp of the Wastelands has fallen. In its strongroom lies a bolt of black iron as long as a spear."],
    ["miku", "The bolt of our gate. It isn't broken. It isn't even scratched. Someone lifted it out."],
    ["kagari", "Only a Kurogane could have been standing on that side of the door."],
    ["miku", "...Then the Violet Shadow will tell me which one."],
    ["shiden", "His fortress lies north, beyond the Poison Valley."],
    [null, "The road north begins in the Poison Valley... (Map → The Poison Valley)"],
  ] },
  valley13: { title: "The Poison Valley", lines: [
    [null, "Green mist crawls between dead trees. Somewhere in it, something growls."],
    ["shiden", "Breathe through your masks. This mist eats lungs."],
    ["hotaru", "My drones can filter it around us. For a while, anyway."],
    ["miku", "Then we move fast. The Violet Shadow is waiting at the end of this valley."],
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
  renji16: { title: "A Friendly Wind", lines: [
    [null, "The mist parts for a moment. Someone is sitting on a dead branch, eating a rice ball."],
    ["renji", "Four shadow ninjas behind you. Well. There were four."],
    ["miku", "You killed them without a sound?"],
    ["renji", "I laughed a little. Renji, wandering swordsman. I follow the wind, and lately it all blows north."],
    ["renji", "Free warning: the fortress up there stands on burnt ground. Old burnt ground. You might recognize it."],
    ["miku", "Wait. What do you mean?"],
    ["renji", "Call me at the Summon shrine if the wind turns bad!"],
    [null, "The branch is empty. Only a few grains of rice remain."],
  ] },
  truth18: { title: "What Shiden Saw", lines: [
    [null, "Night. The fire is low. Shiden sits down across from Miku and puts his blade on the ground between them."],
    ["shiden", "I was nine. The Violet Shadow's men raised me. That night they gave me a lantern and told me to signal when the gate opened."],
    ["shiden", "So I watched the gate. I saw who lifted the bolt. He wore your crest, Miku. On his back, like a son of the house."],
    ["miku", "A Kurogane burned Kurogane? You're lying."],
    ["shiden", "I raised the lantern. That part is mine, and I have carried it for ten years. The face, you have to see for yourself."],
    [null, "Miku picks up his blade. For a long moment, nobody breathes. Then she hands it back to him, handle first."],
    ["miku", "You were nine. He wasn't. Walk in front of me tomorrow, Shiden. Not because I doubt you. Because you know the way."],
  ] },
  hotaru19: { title: "The Long Story", lines: [
    ["miku", "You said it was a long story. We have until sunrise."],
    ["hotaru", "I was a field medic. For the other side. I patched up raiders and never asked where the burns came from."],
    ["hotaru", "One day they brought in a village instead of soldiers. I took my drones and walked out."],
    ["hotaru", "A dying woman there told me a girl had escaped the Kurogane fire. I've been looking for you ever since."],
    ["miku", "Why?"],
    ["hotaru", "Because I wanted to save one person from that night. Just one."],
    ["miku", "...You're a little late. But you're here."],
  ] },
  boss20: { title: "The Venom Warlord", lines: [
    ["shiden", "The Venom Warlord guards the only bridge to the fortress."],
    ["iwao", "Then the bridge is ours."],
    ["warlord", "You should turn back, girl. He asked me to frighten you, not to kill you. I never understood why."],
    ["kagari", "Poison burns too. Let's light the way open."],
  ] },
  boss20_after: { title: "The Bridge Falls", lines: [
    ["warlord", "Impossible... The mist... should have..."],
    ["hotaru", "My drones have been cleaning the air for days. Your poison stopped working on us."],
    ["shiden", "Past this bridge there is nothing but the fortress. And him."],
    ["miku", "Four more camps. Then it ends where it began."],
  ] },
  home22: { title: "Burnt Ground", lines: [
    [null, "Under the black walls of the fortress, Miku stops. There is a stump here, and a child's height marked on it with a knife."],
    ["miku", "This was our cherry tree. This is our courtyard. He built his fortress on top of my home."],
    ["kagari", "Two rows of marks. Whose is the taller one?"],
    ["miku", "Takeru's. He always let me stand on my toes."],
    [null, "Next to the taller row, a new mark. The cut is fresh."],
    ["shiden", "Miku..."],
    ["miku", "Don't. Not one word. Let's go inside."],
  ] },
  boss24: { title: "The Violet Shadow", lines: [
    [null, "At the top of the black fortress, a figure in violet waits, lightning crawling over his blade."],
    ["violet", "So the last Kurogane finally comes home. You've grown. You don't need to stand on your toes anymore."],
    ["miku", "Take off the mask."],
    ["violet", "Take it from me."],
    ["shiden", "I finally chose the right side. You taught me what the wrong one looks like."],
    ["kagari", "Together, Miku. Like we swore."],
  ] },
  end24: { title: "Under the Mask", lines: [
    [null, "The mask cracks in two and falls. Golden hair. Amber eyes. A face from a grave Miku dug herself."],
    ["takeru", "Hello, little sister."],
    ["miku", "I buried you. I buried an empty coat and cried over it for ten years."],
    ["takeru", "I was the eldest. I bled for that clan. And the seal chose you, a child who couldn't even lift the sword."],
    ["takeru", "A voice under the mountain promised me the seal if I opened the gate. I thought they would only take it. I didn't know about the fire."],
    ["miku", "You knew by morning. And you put on the mask anyway."],
    [null, "Her blade stops a finger from his throat. It stays there for a long time."],
    ["miku", "Tie him up. Death is too easy. He is going to help me fix this."],
    ["takeru", "You can't. I was only keeping his chains warm. Now that I've lost... he is waking up."],
    [null, "Far to the north, under the ice, something opens one ember eye. The road goes on. (Map → The Frozen North)"],
  ] },
  north25: { title: "The Lock", lines: [
    [null, "Snow. The mark on Miku's hand has been burning since the fortress fell."],
    ["miku", "Talk, Takeru. Who is waking up?"],
    ["takeru", "The Ashen Emperor. Three hundred years ago he tried to burn the world and rule what was left. Our ancestors locked him under his own throne."],
    ["takeru", "The Kurogane seal isn't a treasure, Miku. It's the lock. When our clan died, it cracked. That was the Great Collapse."],
    ["kagari", "The cities, the sky, all of it... because one gate was opened."],
    ["takeru", "Yes. Because I opened it."],
    ["miku", "Then where do we mend a broken lock?"],
    ["takeru", "Where it was forged. The ice clan, at the end of the Frozen North. If any of them are left."],
  ] },
  yuki26: { title: "The Last Snow", lines: [
    [null, "An ice needle lands between Miku's feet. Another one points at Takeru's heart."],
    ["yuki", "Leave the one in chains. The rest of you may go home."],
    ["miku", "He's my prisoner. Get in line."],
    ["yuki", "...That mark on your hand. You carry the seal. My grandmother made it."],
    ["yuki", "I am Yuki. My clan guarded the forge until our own captain sold it to the voice under the ice. Now he wears a white mask."],
    ["shiden", "A traitor from the inside. It seems he only knows one trick."],
    ["yuki", "I will show you the way. When you need my needles in a fight, call me at the Summon shrine."],
  ] },
  whisper28: { title: "The Whisper", lines: [
    [null, "Miku wakes up standing in the snow, her sword drawn. She does not remember getting up."],
    ["mirror", "You were so close. One small cut, and he would have paid for everything."],
    ["miku", "Who's there?"],
    ["mirror", "The only one who was with you all those ten years. When you were hungry. When you hated. I kept you warm."],
    ["kagari", "Miku? Who are you talking to? Why are you standing over Takeru's tent?"],
    ["miku", "...Nobody. Go back to sleep."],
    [null, "The mark on her hand has turned from red to black."],
  ] },
  boss30: { title: "White Oni", lines: [
    [null, "A frozen gate. In front of it, a general in white armor, and a hundred soldiers under the snow behind him."],
    ["oni", "Little Yuki brought guests. Your grandmother begged too, at the end."],
    ["yuki", "She did not beg. She was counting how many of you she had already hit."],
    ["oni", "The Emperor pays his debts. What does your clan pay you, last one?"],
    ["iwao", "I have met many men who sold their oath. All of them were hollow when you hit them."],
    ["miku", "Then let's hear how this one sounds."],
  ] },
  boss30_after: { title: "The Cold Forge", lines: [
    ["oni", "Mend it if you like... The lock was never the weak part. It is the one who carries it..."],
    [null, "Behind the gate the old forge stands dark. Yuki puts her hand on the anvil and closes her eyes."],
    ["yuki", "I can hold the crack together. But the seal has fed on ten years of hate. Something is living in it now."],
    ["hotaru", "Something with Miku's voice. I heard her talking in her sleep. Two voices, one mouth."],
    ["yuki", "At the top of the glacier there is a mirror lake. The seal shows its bearer there as she is. Then one of them walks back down."],
  ] },
  renji32: { title: "Bad Wind", lines: [
    ["renji", "Found you! You people are terrible at being followed. Everyone can do it."],
    ["miku", "Renji. You're not laughing."],
    ["renji", "No. The wind turned. There's an army coming out of the ground in the old capital. Empty armor, marching. Thousands."],
    ["shiden", "The imperial army. The one that vanished with him."],
    ["renji", "They aren't attacking anyone yet. They're just building a road. It leads straight to your shelter, Miku."],
    ["miku", "Then we finish this climb, and we meet them on that road."],
  ] },
  takeru34: { title: "Two Rows of Marks", lines: [
    [null, "The last camp before the lake. Miku throws a blanket at the prisoner without looking at him."],
    ["takeru", "I went back every year, you know. To that tree. I cut your mark where I thought you'd be."],
    ["miku", "Were you ever right?"],
    ["takeru", "Never. You were always taller."],
    ["miku", "I don't forgive you."],
    ["takeru", "I know. I didn't ask. I only want to be useful once, before the end."],
    [null, "She doesn't answer. But that night, she loosens the chain by one link."],
  ] },
  boss36: { title: "Mirror Lake", lines: [
    [null, "The ice is black and perfectly still. Miku looks down. The one looking back at her has white hair, and smiles first."],
    ["mirror", "Finally, face to face. Give me the hand with the seal. I'll do what you're too soft to do."],
    ["miku", "Kill Takeru?"],
    ["mirror", "Takeru. Shiden. The healer who patched up raiders. Everyone who was on the wrong side of that night."],
    ["kagari", "Miku! We're here. All of us."],
    ["mirror", "They will leave you too, last one. They always do."],
    ["miku", "Then I'd better not be last. Everyone, with me!"],
  ] },
  end36: { title: "Not the Last", lines: [
    [null, "The shadow kneels on the ice. Miku lowers her sword and sits down in front of her."],
    ["mirror", "What are you waiting for? Finish it. That's how we survive."],
    ["miku", "It is. You got a little girl through ten winters. I never thanked you."],
    ["mirror", "...I'm so tired of being angry."],
    ["miku", "I know. Come home. I'll carry it from here, and I won't be carrying it alone."],
    [null, "Two hands touch the ice from both sides. The black drains out of the seal, and for the first time it shines gold."],
    ["yuki", "The lock is whole. Now somebody has to go and close the door."],
    [null, "South, over the old capital, the sky begins to glow. (Map → The Ashen Throne)"],
  ] },
  ash37: { title: "The Empty Army", lines: [
    [null, "The old capital. It is snowing here too, but the flakes are warm and grey."],
    ["hotaru", "It's ash. All of it. My drones say this city has been burning for three hundred years."],
    ["iwao", "Armor on the road. Standing. Nobody inside."],
    ["takeru", "They gave him their names so they would live forever. This is what he made of the promise."],
    ["miku", "Then we'll do them a favor. Forward."],
  ] },
  goro39: { title: "Road Block", lines: [
    [null, "The imperial road is blocked by a wall of scrap forty feet high. Someone on top of it is singing, badly."],
    ["goro", "Took you long enough! Nobody marches on my favorite shelter. I've been stacking since Tuesday."],
    ["kagari", "You stopped an army with garbage?"],
    ["goro", "Scrap! It's called scrap! And bad news: they woke up the big one. Not the rusty Colossus you play with. A new one, right out of the box."],
    ["iwao", "How big?"],
    ["goro", "You know how you feel next to normal people? Like that. But for you."],
  ] },
  oath41: { title: "The Oath", lines: [
    [null, "The night before the palace gates. Kagari lights a small flame in his palm, the way he did ten years ago."],
    ["kagari", "I never told you why I swore that oath. Akagane saw the smoke that night. My father said it wasn't our war."],
    ["miku", "...You were a boy, Kagari."],
    ["kagari", "I was the heir. So I ran toward the fire alone, and I found you. I swore that nobody would ever watch you burn again."],
    ["miku", "Then hear mine. When this is over, there will be no last Kurogane and no lost Akagane. One gate. Open to both."],
    ["iwao", "And one shield."],
    ["kagari", "I thought you were asleep!"],
  ] },
  boss42: { title: "Fresh out of the Box", lines: [
    [null, "The palace gate opens by itself. It is not a gate. It is a pair of feet."],
    ["colossus", "UNIT TWO ONLINE. ORDER RECEIVED THREE HUNDRED YEARS AGO. ORDER STILL VALID."],
    ["goro", "Look at those joints! No rust at all! Can I keep the head?"],
    ["shiden", "Stay out of its shadow and hit the knees."],
    ["miku", "You heard them. Knees first. The head goes to Goro."],
  ] },
  boss42_after: { title: "His Voice", lines: [
    [null, "The machine falls and the whole street jumps. Out of its broken chest comes a voice that isn't a machine's."],
    ["emperor", "The key, brought to my door. By the same hand that turned it once. Well done, Takeru."],
    ["takeru", "I'm not yours anymore."],
    ["emperor", "You opened one gate out of envy. You will open the next one out of love. It makes no difference to a gate."],
    ["miku", "Don't listen to him. That's how he gets in."],
  ] },
  takeru45: { title: "What a Lock Needs", lines: [
    ["yuki", "There is something I should have told you at the forge. The first time, the tomb was not closed from the outside."],
    ["miku", "What does that mean?"],
    ["yuki", "Someone of Kurogane blood stayed in there with him. A lock needs someone to turn it. From inside."],
    [null, "Nobody speaks. Miku looks at the golden mark on her hand, and then she laughs."],
    ["miku", "So that's why it chooses someone. Good. At least I know the plan now."],
    [null, "Takeru looks at the same mark. He doesn't laugh. And he doesn't say anything, either."],
  ] },
  boss48: { title: "The Ashen Emperor", lines: [
    [null, "The throne hall has no roof. On the throne sits a man of cracked gold, and the ash falls upward around him."],
    ["emperor", "Every clan ends. I only asked yours to go first. Kneel, last Kurogane, and I will let you be the last forever."],
    ["miku", "You keep calling me that. Count again."],
    ["kagari", "Akagane is here."],
    ["iwao", "The shield is here."],
    ["hotaru", "One healer. Formerly on the wrong side."],
    ["shiden", "One lantern boy. Same."],
    ["miku", "And a Kurogane never kneels. Let's end this!"],
  ] },
  end48: { title: "The Gate", lines: [
    [null, "The Emperor falls back through the floor of his own throne, into the dark. The tomb door hangs open behind him."],
    ["miku", "Kagari. Take care of the shelter. Someone has to turn the lock from—"],
    [null, "A hand catches her wrist. The seal slides from her skin to his like it was always meant to know them both."],
    ["takeru", "You used to stand on your toes to reach me. Let me do the reaching this time."],
    ["miku", "Takeru, no. No! I haven't forgiven you yet! You don't get to leave before that!"],
    ["takeru", "Then stay angry with me a little longer. I opened a gate once, Miku. Let me be the one who closes it."],
    [null, "The door shuts without a sound. A golden seal burns on the stone, and goes out. Over the capital, the ash stops falling."],
  ] },
  epilogue: { title: "The First Clan", lines: [
    [null, "Spring. Where the black fortress stood there is a courtyard again, and a gate of black iron. It is open."],
    ["goro", "Hinges by me. Guaranteed three hundred years. Four if you oil them."],
    ["yuki", "You cannot count."],
    ["renji", "Smell that? The wind smells like rice. I think I'll stay until lunch. Or a year."],
    ["hotaru", "Forty new people at the gate this morning. Three of them asked if this is where the last clan lives."],
    ["miku", "What did you tell them?"],
    ["kagari", "That they were three hundred names too late. It's the first one now."],
    [null, "By the gate, a young cherry tree. On its trunk are two rows of marks. The taller one is already far above Miku's head."],
    ["miku", "...You win, big brother. I forgive you."],
    [null, "The Endless Tower, the Expedition and the weekly Colossus are still waiting. Thank you for playing."],
  ] },
  colossus: { title: "Iron Colossus", lines: [
    [null, "The ground shakes. Something enormous walks out of the old foundry ruins, red eyes burning."],
    ["colossus", "TARGETS DETECTED. CLAN SIGNATURE: KUROGANE. ORDER: ERASE."],
    ["shiden", "A war machine from before the fall. The Violet Shadow found it, but he never built it. Someone much older did."],
    ["iwao", "It is made of iron. So is my will."],
    ["miku", "We don't need to beat it in one day. Hit it hard, pull back, and come back stronger."],
  ] },
  colossus_after: { title: "A Dent in the Armor", lines: [
    [null, "The Colossus stomps back into the ruins, sparks pouring from its cracked plating."],
    ["hotaru", "It's repairing itself. It will be back next week."],
    ["kagari", "So will we. Every week, a little stronger."],
  ] },
};
// scenes in the order they happen: [key, background, camp, who is on the card, "pre" = before the fight]. Camp 0 = prologue or weekly boss
const SCENES = [["intro", "village", 0, "miku"], ["iwao", "waste", 2, "iwao"], ["hotaru", "waste", 4, "hotaru"], ["boss5", "waste", 5, "boss", "pre"], ["boss5_after", "waste", 5, "miku"], ["shiden", "waste", 6, "shiden"], ["goro8", "waste", 8, "goro"],
  ["boss10", "waste", 10, "fang", "pre"], ["boss10_after", "waste", 10, "miku"], ["end12", "waste", 12, "kagari"],
  ["valley13", "valley", 13, "shiden", "pre"], ["boss15", "valley", 15, "warlord", "pre"], ["boss15_after", "valley", 15, "iwao"], ["renji16", "valley", 16, "renji"], ["truth18", "valley", 18, "shiden"], ["hotaru19", "valley", 19, "hotaru"],
  ["boss20", "valley", 20, "warlord", "pre"], ["boss20_after", "valley", 20, "hotaru"], ["home22", "arena", 22, "miku"], ["boss24", "arena", 24, "violet", "pre"], ["end24", "arena", 24, "takeru"],
  ["north25", "snow", 25, "takeru", "pre"], ["yuki26", "snow", 26, "yuki"], ["whisper28", "snow", 28, "mirror"], ["boss30", "snow", 30, "oni", "pre"], ["boss30_after", "snow", 30, "yuki"], ["renji32", "snow", 32, "renji"], ["takeru34", "snow", 34, "takeru"],
  ["boss36", "snow", 36, "mirror", "pre"], ["end36", "snow", 36, "miku"],
  ["ash37", "ash", 37, "iwao", "pre"], ["goro39", "ash", 39, "goro"], ["oath41", "ash", 41, "kagari"], ["boss42", "ash", 42, "colossus", "pre"], ["boss42_after", "ash", 42, "emperor"], ["takeru45", "ash", 45, "yuki"],
  ["boss48", "ash", 48, "emperor", "pre"], ["end48", "ash", 48, "takeru"], ["epilogue", "arena", 48, "miku"],
  ["colossus", "waste", 0, "colossus"], ["colossus_after", "waste", 0, "hotaru"]];
const sceneAt = ([k, , n]) => n ? `Camp ${n}` : k === "intro" ? "Prologue" : "Weekly boss";
const STORY_PRE = {}, STORY_POST = {};   // before the fight / after the first win: camp -> scenes, played in a row
for (const [k, , n, , pre] of SCENES) if (n) ((pre ? STORY_PRE : STORY_POST)[n] = (pre ? STORY_PRE : STORY_POST)[n] || []).push(k);
const playScenes = ([k, ...rest], then) => playStory(k, rest.length ? () => playScenes(rest, then) : then);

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
const heroCap = () => Math.floor(3.5 + 1.5 * S.b.dojo);   // close to the level a player really has, so the Dojo matters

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
const TECH_TOP = 10, techMax = () => Math.min(TECH_TOP, S.b.lab);   // a Laboratory above this level would give nothing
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
const starCost = st => ({ crystal: [60, 120, 240, 480][st - 1] });
const starTxt = n => "★".repeat(n) + "☆".repeat(5 - n);

// Arena
const league = r => r < 1100 ? ["Bronze", "🥉"] : r < 1300 ? ["Silver", "🥈"] : r < 1600 ? ["Gold", "🥇"] : ["Diamond", "💎"];
// the online Arena: you fight a copy of another player's defense team (levels, stars, gear, artifacts), played by the server. More in arenaTeam (state.js) and sunucu/src/match.js
// keep: what the server sends about every unit after each move, in this order
const PVP = { team: 4, keep: ["hp", "energy", "av", "burn", "burnDps", "poison", "pStack", "pDmg", "stun", "silence", "broken", "tough", "atk", "dealt"], more: ["ward", "cnt", "risen"] };
// names in the style players pick for themselves
function rivalName() {
  const first = "Kaan Mert Emir Arda Ege Deniz Defne Elif Zeynep Baran Yusuf Selin Alp Berk Ceren Leo Max Noah Mia Lena Luca Nico Ivan Kenji Haru Sora Aiko Ren Yuna Mina Omar Lina Sam Alex Mateo Diego Ana Felix Nora Theo".split(" ");
  const a = "Dark Silent Lucky Red Frost Iron Swift Night Storm Lone Wild Ghost Ash Gold Blue Tiny".split(" "), b = "Fox Wolf Ronin Blade Tiger Crow Panda Lotus Shadow Hawk Viper Moon Raven Otter Bear Fang".split(" ");
  const r = Math.random(), low = s => Math.random() < 0.4 ? s.toLowerCase() : s, num = () => [Math.floor(Math.random() * 100), 7, 34, 61, 2000 + Math.floor(Math.random() * 13)][Math.floor(Math.random() * 5)];
  const w = rnd(a), x = rnd(b);
  return (r < 0.25 ? low(rnd(first)) + num() : r < 0.45 ? low(rnd(first) + rnd(["x", "s", "can", "o", "y", "z"])) : r < 0.6 ? low(w + x) : r < 0.75 ? `${w} ${x}` : r < 0.88 ? low(x) + num() : low(rnd(first) + x)).slice(0, 14);
}
const ARENA_UNLOCK = 3, ARENA_CRYSTAL = 15;

// ---- Etkinlikler: giriş ödülü, başarımlar, haftalık boss ----
// 28-day calendar: each week pays more, every 7th day is a big one (day 28 is the jackpot)
const LOGIN = [0, 1, 2, 3].flatMap(w => [{ crystal: 30 + 10 * w }, { get scrap() { return worth("scrap", w + 1, 500 * (w + 1)); } }, { shards: 5 + w }, { get food() { return worth("food", w + 1, 500 * (w + 1)); } }, { crystal: 60 + 20 * w }, { item: 1 },
  [{ crystal: 150 }, { crystal: 150, shards: 15 }, { crystal: 200, item: 1 }, { crystal: 400, shards: 30, item: 1 }][w]]);
const loginTxt = r => [costTxt(Object.fromEntries(Object.entries(r).filter(([k]) => RES[k]))), r.shards ? `⭐ ${r.shards} hero shards` : "", r.item ? "🎁 Rare+ gear" : ""].filter(Boolean).join(" + ");
const loginReady = () => dayTurned(S.login.last);
const ACH = [
  { k: "camp5",  text: "Clear Camp 5",            v: () => S.stage - 1, n: 5,  rw: 50 },
  { k: "camp12", text: "Clear the Wastelands",    v: () => S.stage - 1, n: 12, rw: 150 },
  { k: "camp24", text: "Defeat the Violet Shadow", v: () => S.stage - 1, n: 24, rw: 500 },
  { k: "camp36", text: "Face the shadow at Mirror Lake", v: () => S.stage - 1, n: 36, rw: 700 },
  { k: "camp48", text: "Defeat the Ashen Emperor", v: () => S.stage - 1, n: 48, rw: 1000 },
  { k: "win50",  text: "Win 50 battles",          v: () => S.stats.wins, n: 50, rw: 100 },
  { k: "ult100", text: "Use 100 ults",            v: () => S.stats.ults, n: 100, rw: 100 },
  { k: "arena10", text: "Win 10 arena battles",   v: () => S.arena.wins + (S.pvp?.wins || 0), n: 10, rw: 100 },
  { k: "hero5",  text: "Gather 5 heroes",         v: () => Object.keys(S.heroes).length, n: 5, rw: 80 },
  { k: "hero8",  text: "Gather all 8 heroes",     v: () => Object.keys(S.heroes).length, n: 8, rw: 300 },
  { k: "hq8",    text: "Command Center level 8",  v: () => S.b.hq, n: 8, rw: 120 },
  { k: "sum30",  text: "Summon 30 times",         v: () => S.summon.total, n: 30, rw: 100 },
  { k: "star3",  text: "Raise a hero to ★3",      v: () => Math.max(...Object.values(S.heroes).map(h => h.stars || 1)), n: 3, rw: 80 },
];
const achReady = () => ACH.filter(a => !S.ach[a.k] && a.v() >= a.n).length;
// weeks start on Monday, at the player's midnight. Older saves hold a key like "2026-52": they keep this week's progress
const weekNo = () => Math.floor((Math.floor((gameNow() - gameDate().getTimezoneOffset() * 6e4) / 864e5) + 3) / 7), weekKey = () => "w" + weekNo();
const weekTurned = o => { if (/^\d+-\d+$/.test(o.week)) o.week = weekKey(); return o.week !== weekKey(); };
function wbossCheck() {
  if (!timeKnown()) return; const w = S.wboss, wk = weekKey();
  if (weekTurned(w)) Object.assign(w, { week: wk, dmg: 0, prog: 0, best: 0, claimed: {} });
  if (dayTurned(w.date)) { w.date = dayKey(); w.tries = 2; }
}
// weekly boss scales to your full team (best TEAM_MAX heroes + troop bonus), so it is beatable at any point of the game.
// progress is counted in "Colossus HPs" dealt this week: 1.0 = one full Colossus destroyed
const WB_TIERS = [{ prog: 0.5, rw: { crystal: 40 } }, { prog: 1, rw: { crystal: 80 }, shards: 5 }, { prog: 3, rw: { crystal: 150 }, shards: 10 }, { prog: 6, rw: { crystal: 300 }, shards: 20 }];
const wbGrow = () => 0.6 + 0.14 * Math.min(60, clanLevel());   // stronger clans use more ults and skills in 8 rounds
const WB_K = { hp: 10, atk: 0.07 };   // simulated: a good full-team fight takes 90-100% of its HP, kills it roughly half the time
function colossusStats() {
  const top = Object.keys(S.heroes).map(heroStats).sort((a, b) => unitPower(b.hp, b.atk) - unitPower(a.hp, a.atk)).slice(0, TEAM_MAX), tb = troopBonus(S.troops, true);
  const A = top.reduce((s, h) => s + h.atk, 0) * (1 + tb.atk), H = top.reduce((s, h) => s + h.hp, 0) * (1 + tb.hp);
  return { hp: Math.round(A * WB_K.hp * wbGrow()), atk: Math.round(H * WB_K.atk) };
}

// Clan boss: the whole clan shares Orochi's HP. Each level is stronger; it starts again at level 1 every Monday. The server plays Orochi and counts the damage (sunucu/)
// Orochi hits as hard as the attacking team can take, so everybody gets a real fight; how much HP goes depends on the team
const RAID = { camp: 10, seats: 20, tries: 2, rounds: 8, hp0: 5000, grow: 1.6, atk: 0.12, rage: 1.25, par: 16,
  lvRw: { crystal: 25 }, tiers: [{ k: 1, rw: { crystal: 30 } }, { k: 4, rw: { crystal: 60 }, shards: 3 }, { k: 8, rw: { crystal: 100 }, shards: 6 }, { k: 12, rw: { crystal: 150 }, shards: 10 }] };
const raidHp = lv => Math.round(RAID.hp0 * RAID.grow ** (lv - 1));
// what a fair fight takes off Orochi, from the team's attack: the personal goals are counted in this
const raidPar = h => Math.round(Object.values(h).reduce((a, x) => a + x.atk, 0) * RAID.par);

// Ki Tapınağı (çağırma)
const SUMMON_COST = 60, SUMMON10_COST = 540, PITY = 30;
const freeSummon = () => dayTurned(S.summon.free);
// an artifact from Summon: only ones a hero of the clan can wear
function gainArt() {
  S.summon.ap = 0; const A = S.art, k = rnd(Object.keys(ARTS).filter(k => !ARTS[k].of || S.heroes[ARTS[k].of]));
  if (!A.lv[k]) { A.lv[k] = 1; A.n[k] = 0; return { art: k, sub: "New artifact", fresh: true }; }
  if (A.lv[k] >= ART_MAX) { S.res.crystal += ART_SPARE; return { art: k, sub: `Max · 💠${ART_SPARE}` }; }
  if (++A.n[k] >= A.lv[k]) { A.n[k] = 0; A.lv[k]++; return { art: k, sub: `Now Lv ${A.lv[k]}`, fresh: true }; }
  return { art: k, sub: `Copy ${A.n[k]}/${A.lv[k]}` };
}
function summonOnce() {
  S.summon.pity++; S.summon.total++; S.summon.ap = (S.summon.ap || 0) + 1;
  const r = Math.random();
  if (r < 0.04 || S.summon.pity >= PITY) {
    S.summon.pity = 0;
    const id = rnd(SUMMON_HEROES);
    if (!S.heroes[id]) { S.heroes[id] = { lv: 1, eq: {}, stars: 1, shards: 0 }; if (S.team.length < TEAM_MAX) S.team.push(id); shareLv(); return { hero: id, isNew: true }; }
    S.heroes[id].shards += 25; return { hero: id, n: 25 };
  }
  if (r < 0.04 + ART_CHANCE || S.summon.ap >= ART_PITY) return gainArt();
  if (r < 0.36) { const id = rnd(Object.keys(S.heroes)); S.heroes[id].shards += 3; return { hero: id, n: 3 }; }
  if (r < 0.62) { const it = dropItem(Math.max(1, S.stage - 1), 0.15); return { item: it }; }
  const k = rnd(["scrap", "food", "crystal"]), amt = k === "crystal" ? 15 : worth(k, 0.5, 250);
  S.res[k] += amt; return { res: k, n: amt };
}
const cardAt = i => 0.35 + i * 0.16;   // seconds until card i of the results turns over
function summonHtml(results) {
  const buy = `<div class="hact"><button class="b alt" data-act="summon" data-arg="1" ${needAttr({ crystal: SUMMON_COST })}>Summon x1<br>${price({ crystal: SUMMON_COST })}</button>
    <button class="b" data-act="summon" data-arg="10" ${needAttr({ crystal: SUMMON10_COST })}>Summon x10<br>${price({ crystal: SUMMON10_COST })}</button></div>`;
  if (results) {
    const star = results.find(x => x.isNew);
    const card = (x, i) => { const [pic, name, sub, col] = x.art ? [artPic(x.art, 48), ARTS[x.art].name, x.sub, x.fresh ? "#ff9a6b" : "#d8a48a"] : x.item ? [SLOTS[x.item.slot].icon, x.item.name, RARITY[x.item.rarity].name, RARITY[x.item.rarity].color]
      : x.hero ? [`<img src="${ART.portrait(x.hero)}" alt="">`, HEROES[x.hero].name, x.isNew ? "New hero" : `Shards x${x.n}`, x.isNew || x.n > 3 ? "#ffc53d" : "#b08cff"] : [RES[x.res].icon, RES[x.res].name, "+" + fmt(x.n), "#8b93a7"];
      return `<div class="scard g${RITUAL.gradeOf(x)}" style="--c:${col};--d:${cardAt(i)}s"><div>${pic}</div><b>${name}</b><small>${sub}</small></div>`; };
    return `<div class="sm open">${star ? `<div class="snew"><img src="art/${star.hero}-big.webp" alt=""><div><small>New hero</small><b>${HEROES[star.hero].name}</b></div></div>` : ""}
      <div class="sgrid ${results.length > 1 ? "" : "one"}">${results.map(card).join("")}</div><div class="sfoot">${buy}<button class="b alt full" style="margin-top:8px" data-act="shrine">Done</button></div></div>`;
  }
  return `<div class="sm"><div class="stitle"><b>Ki Shrine</b><small>Call wandering ninjas and lost artifacts</small></div>
    <div class="sfoot"><div class="spool">${SUMMON_HEROES.map(id => `<div class="${S.heroes[id] ? "" : "un"}">${avatar(id, 56)}<small>${S.heroes[id] ? HEROES[id].name : "???"}</small></div>`).join("")}</div>
    <div class="row"><small>Hero 4% · Artifact ${ART_CHANCE * 100}%, 1 in every ${ART_PITY} for sure</small><small style="margin-left:auto">Hero in ${PITY - S.summon.pity}</small></div><div class="bar"><div class="fill" style="width:${S.summon.pity / PITY * 100}%"></div></div>
    ${freeSummon() ? `<button class="b teal full" style="margin-top:12px" data-act="summon" data-arg="free">Free daily summon</button>` : ""}${buy}</div></div>`;
}

const ENEMIES = {
  raider: { name: "Raider", hp: 80, atk: 10 }, dog: { name: "Cursed Hound", hp: 60, atk: 14 }, robot: { name: "Karakuri Guard", hp: 130, atk: 9 },
  sniper: { name: "Masked Archer", hp: 55, atk: 18 }, boss: { name: "Crimson Mask", hp: 320, atk: 20 },
  toxic: { name: "Venom Oni", hp: 150, atk: 14 }, shade: { name: "Shadow Ninja", hp: 70, atk: 20 }, warlord: { name: "Venom Warlord", hp: 360, atk: 24 },
  violet: { name: "Violet Shadow", hp: 600, atk: 30 },
  frost: { name: "Frost Raider", hp: 110, atk: 17 }, ash: { name: "Ash Soldier", hp: 140, atk: 16 },
  orochi: { name: "Orochi", hp: 1000, atk: 20 }, oni: { name: "White Oni", hp: 420, atk: 26 }, mirror: { name: "Miku's Shadow", hp: 480, atk: 30 }, titan: { name: "Iron Colossus II", hp: 640, atk: 24 }, emperor: { name: "Ashen Emperor", hp: 680, atk: 32 },
};
// what some enemies do besides hitting (shown on the camp sheet)
const ETRAIT = { toxic: "poisons on hit", shade: "may silence a hero (no ult)", violet: "big attack silences your team", warlord: "big attack burns", boss: "enrages below half HP",
  frost: "may slow a hero", ash: "burns on hit", oni: "big attack slows your team", mirror: "big attack heals her", titan: "very tough", orochi: "breathes fire at anyone, big attack burns the whole team", emperor: "big attack burns and silences" };
// Savaş hareket ayarları: menzil (px), hız (px/sn), saldırı aralığı (sn)
const COMBAT = {
  miku: { range: 42, speed: 85, int: 0.9 }, kagari: { range: 140, speed: 70, int: 1.1, proj: "fire" }, iwao: { range: 44, speed: 60, int: 1.3 },
  renji: { range: 42, speed: 100, int: 0.75 }, yuki: { range: 160, speed: 70, int: 1.2, proj: "ice" }, goro: { range: 44, speed: 65, int: 1.1 },
  hotaru: { range: 150, speed: 70, int: 1.2, proj: "light" }, shiden: { range: 120, speed: 85, int: 0.9, proj: "kunai" }, troop: { range: 36, speed: 80, int: 1.0 },
  troopGun: { range: 150, speed: 70, int: 1.2, proj: "bullet" }, troopShield: { range: 34, speed: 58, int: 1.3 },
  raider: { range: 40, speed: 70, int: 1.2 }, dog: { range: 38, speed: 100, int: 0.9 }, robot: { range: 46, speed: 45, int: 1.5 },
  sniper: { range: 190, speed: 55, int: 1.6, proj: "bullet" }, boss: { range: 60, speed: 55, int: 1.4 },
  toxic: { range: 44, speed: 55, int: 1.4 }, shade: { range: 140, speed: 85, int: 1.0, proj: "kunai" }, warlord: { range: 60, speed: 55, int: 1.3 },
  orochi: { range: 200, speed: 40, int: 1.3, proj: "fire" }, violet: { range: 50, speed: 80, int: 0.9 }, colossus: { range: 80, speed: 28, int: 1.5 },
  frost: { range: 46, speed: 65, int: 1.2 }, ash: { range: 44, speed: 60, int: 1.2 }, oni: { range: 60, speed: 55, int: 1.3 }, mirror: { range: 50, speed: 85, int: 0.9 }, titan: { range: 60, speed: 28, int: 1.5 }, emperor: { range: 60, speed: 50, int: 1.3 },
};
const STAGE_COUNT = 48, BOSS_CAMPS = [5, 10, 15, 20, 24, 30, 36, 42, 48];
// stamina: camp fights cost it, it refills over time (rewards may push it past the max)
const EN_MAX = 60, EN_REGEN = 300, EN_BUY = { gain: 30, cost: 40, perDay: 2 };
// Nightmare: after Camp 48 every camp returns stronger. Nightmare camp c is numbered 48 + c and needs Clan Level 49 to 60; S.night counts the cleared ones
const campOf = n => n > STAGE_COUNT ? n - STAGE_COUNT : n, campName = n => (n > STAGE_COUNT ? "Nightmare " : "Camp ") + campOf(n);
const needLevel = n => n > STAGE_COUNT ? STAGE_COUNT + Math.ceil(campOf(n) / 4) : n;   // Clan Level a camp asks for
const campDone = n => n > STAGE_COUNT ? campOf(n) <= S.night : n < S.stage;
const campOpen = n => n > STAGE_COUNT ? S.stage > STAGE_COUNT && campOf(n) <= S.night + 1 && campOf(n) <= STAGE_COUNT : n <= S.stage;
const isBossCamp = n => BOSS_CAMPS.includes(campOf(n));
const enCost = n => isBossCamp(n) ? 10 : 6;
function energy() {
  const now = gameNow();
  if (S.en.v >= EN_MAX) S.en.t = now;
  else { const g = Math.floor((now - S.en.t) / (EN_REGEN * 1000)); if (g > 0) { S.en.v = Math.min(EN_MAX, S.en.v + g); S.en.t = S.en.v >= EN_MAX ? now : S.en.t + g * EN_REGEN * 1000; } }
  return S.en.v;
}
const enNext = () => S.en.v >= EN_MAX ? 0 : Math.max(0, EN_REGEN - (gameNow() - S.en.t) / 1000);
function addEnergy(n) { energy(); S.en.v += n; }
// camp stars: 1 = win, 2 = at most one hero falls, 3 = win within STAR_ROUNDS rounds
// (normal camps hit 30% harder; simulated: ~90% wins at hero level = camp, most camps lost 2 levels below)
const STAR_ROUNDS = 15, STAR_CHEST = [{ need: 12, rw: { crystal: 40 }, shards: 3 }, { need: 24, rw: { crystal: 80 }, shards: 6 }, { need: 36, rw: { crystal: 150 }, shards: 12 }];
const campStars = k => "★".repeat(k) + "☆".repeat(3 - k);
// endless tower: opens after Camp 10, climbs from camp-5 strength to Camp 24, then +5% per floor, resets every week
const TOWER_UNLOCK = 10;
const TOWER_TOP = 24;
const towerCamp = f => { const c = Math.min(TOWER_TOP, f + 4); return f % 5 ? c : Math.min(TOWER_TOP, Math.ceil(c / 5) * 5); };
const towerMul = f => Math.pow(1.05, Math.max(0, f + 4 - TOWER_TOP));
const towerCost = f => f % 5 ? 6 : 10;
const towerReward = f => ({ crystal: f % 5 ? 8 : 40, ...(f % 2 ? { scrap: worth("scrap", f % 5 ? 0.15 : 0.5, 200) } : { food: worth("food", f % 5 ? 0.15 : 0.5, 160) }) });
function towerEnemies(f) { const m = towerMul(f); return stageEnemies(towerCamp(f)).map(e => Object.assign({}, e, { hp: Math.round(e.hp * m), atk: Math.round(e.atk * m) })); }
function towerCheck() { if (!timeKnown()) return; const t = S.tower, wk = weekKey(); if (weekTurned(t)) Object.assign(t, { week: wk, floor: 0 }); }
// weekend events (Fri-Sun), a different one each week
const EVENTS = [
  { k: "harvest", name: "Harvest Festival", icon: "🌾", text: "Camp and dungeon rewards x2" },
  { k: "kistorm", name: "Ki Storm", icon: "🌀", text: "Heroes gain Ki 50% faster in every battle" },
  { k: "crystal", name: "Crystal Rain", icon: "💠", text: "+50% Ki crystals from camps, dungeons, the tower and the expedition" },
];
const evOfWeek = () => EVENTS[weekNo() % EVENTS.length];
const eventNow = () => [5, 6, 0].includes(gameDate().getDay()) ? evOfWeek() : null;
function evBoost(rw, camp) {   // camp: camp/dungeon rewards (Harvest doubles those only)
  const ev = eventNow(), o = Object.assign({}, rw); if (!ev) return o;
  for (const r in o) { if (ev.k === "harvest" && camp) o[r] *= 2; if (ev.k === "crystal" && r === "crystal") o[r] = Math.round(o[r] * 1.5); }
  return o;
}
// expedition: 10 battles in a row, HP carries over (fallen heroes get up with 10% after a win), pick 1 of 3 boons after each win. 1 run a day
const EXP_UNLOCK = 6, EXP_FLOORS = 10, EXP_UP = -10, EXP_K = 0.09;   // EXP_K: extra enemy strength per floor, because boons pile up
const BOONS = {
  atk: { name: "Sharpened Blades", text: "+15% attack" }, hp: { name: "Iron Skin", text: "+20% max HP" },
  ki: { name: "Ki Overflow", text: "Start every battle with +35 Ki" }, spd: { name: "Swift Feet", text: "+12 speed" },
  burn: { name: "Ember Edge", text: "Your basic attacks burn" }, vamp: { name: "Blood Pact", text: "Basic attacks heal 12% of the damage" },
  brk: { name: "Breaker", text: "Double toughness damage" }, ambush: { name: "Ambush", text: "Enemies start every battle Broken" },
  rest: { name: "Field Rations", text: "Heal the team 50% now" },
};
// the run is set to your real strength when it starts (never above the camp you are up to): floor 10 is as hard as a camp of that level; floors 5 and 10 are boss camps
const expBase = () => Math.min(S.stage + S.night, clanLevel()), expRaw = f => Math.max(1, ((S.exp.run && S.exp.run.base) || expBase()) + EXP_UP + f);
function expEnemies(f) {
  const raw = expRaw(f), n = f % 5 ? raw : Math.max(5, ...BOSS_CAMPS.flatMap(b => [b, b + STAGE_COUNT]).filter(b => b <= raw)), m = 1 + EXP_K * f;
  return stageEnemies(n).map(e => Object.assign({}, e, { hp: Math.round(e.hp * m), atk: Math.round(e.atk * m) }));
}
const expReward = f => evBoost({ crystal: 10 * f, scrap: worth("scrap", 0.15 * f, 100 * f), food: worth("food", 0.15 * f, 80 * f) }, false);
function expCheck() { const e = S.exp; if (dayTurned(e.date)) Object.assign(e, { date: dayKey(), runs: 1 }); }
// weekday dungeons: one resource per day (all three on Sunday), 3 runs a day, 3 difficulty levels
const DUNGEONS = [
  { k: "scrap", name: "Scrapyard Vault", bg: "waste", days: [1, 4, 0], rw: l => ({ scrap: worth("scrap", 0.5 + 0.25 * l, [600, 1600, 4000][l]) }) },
  { k: "food", name: "Ration Depot", bg: "village", days: [2, 5, 0], rw: l => ({ food: worth("food", 0.5 + 0.25 * l, [600, 1600, 4000][l]) }) },
  { k: "ki", name: "Ki Spring", bg: "shrine", days: [3, 6, 0], rw: l => ({ crystal: [20, 40, 70][l] }), shards: [1, 2, 4] },
];
const DNG_CAMP = [5, 10, 20], DNG_RUNS = 3;
const dngOpen = d => S.test || DUNGEONS[d].days.includes(gameDate().getDay());
const dngRuns = () => (dailyCheck(), DNG_RUNS - (S.daily.dng || 0));
const regionStars = (r, off = 0) => REGIONS[r].pos.reduce((a, _, i) => a + (S.stars[REGIONS[r].from + off + i] || 0), 0);
const STAGE_POS = [[22,92],[55,86],[80,76],[52,67],[20,60],[34,48],[70,46],[86,34],[58,27],[26,22],[42,12],[74,7]];
const STAGE_POS2 = [[78,92],[45,87],[18,77],[40,68],[76,62],[62,50],[28,47],[14,35],[42,29],[74,24],[56,13],[26,7]];
const mirrored = p => p.map(([x, y]) => [100 - x, y]);
const REGIONS = [{ name: "The Wastelands", key: "waste", short: "Wastelands", from: 1, pos: STAGE_POS, note: "Attack the red camps, send heroes to gather from the green spots." },
                 { name: "The Poison Valley", key: "valley", short: "Valley", from: 13, pos: STAGE_POS2, note: "Toxic mist, venom oni and the Violet Shadow's ninjas. His fortress waits at the end." },
                 { name: "The Frozen North", key: "snow", short: "North", from: 25, pos: mirrored(STAGE_POS), note: "The ice clan forged the seal here. Something in it has started to whisper." },
                 { name: "The Ashen Throne", key: "ash", short: "Throne", from: 37, pos: mirrored(STAGE_POS2), note: "The old capital, still burning. The Ashen Emperor waits on his throne." }];
const regionOf = n => REGIONS.filter(r => r.from <= n).pop() || REGIONS[0];
const GATHER_TIME = 120, MAX_OFFLINE = 8 * 3600, SAVE_KEY = "sonKlan.v1";

