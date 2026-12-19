// Last Clan: Ashen Roads — content (heroes, skills, enemies, maps, story).
// Map coordinates are in map units: every map image is 660 x 882 units.

const HERO = {
  miku:   { name: "Miku",   role: "Clan Leader", elem: "shadow", hp: 120, ki: 40, atk: 18, def: 8,  spd: 12 },
  kagari: { name: "Kagari", role: "Fire Caster", elem: "fire",   hp: 95,  ki: 60, atk: 16, def: 6,  spd: 10 },
  iwao:   { name: "Iwao",   role: "Guardian",    elem: "steel",  hp: 170, ki: 30, atk: 13, def: 14, spd: 6 },
  hotaru: { name: "Hotaru", role: "Healer",      elem: "light",  hp: 90,  ki: 70, atk: 10, def: 7,  spd: 11 },
  shiden: { name: "Shiden", role: "Storm Scout", elem: "wind",   hp: 105, ki: 50, atk: 16, def: 8,  spd: 15 },
};
const ELEM_COL = { fire: "#ff7a3c", wind: "#b48cff", shadow: "#9a7bff", light: "#ffe27a", steel: "#c9d3dc", ice: "#8fd8ff" };

// t: one = one enemy, all = all enemies, ally = one ally, allies = whole party, self, dead = fallen ally
const SKILLS = {
  miku: [
    { name: "Shadow Strike", lv: 1, ki: 8, t: "one", pow: 2.0, elem: "shadow", fx: "xcut", text: "Heavy shadow slash on one enemy" },
    { name: "Seal Awakening", lv: 4, ki: 14, t: "allies", buff: "atk", fx: "seal", text: "Party deals +30% damage for 3 turns" },
    { name: "Moon Cut", lv: 7, ki: 18, t: "all", pow: 1.3, elem: "shadow", fx: "moon", text: "A crescent wave hits all enemies" },
  ],
  kagari: [
    { name: "Flame Shot", lv: 1, ki: 6, t: "one", pow: 1.7, elem: "fire", fx: "boom", text: "Fire blast on one enemy" },
    { name: "Crimson Fan", lv: 2, ki: 12, t: "all", pow: 1.0, elem: "fire", burn: 1, fx: "wave", text: "Fire wave on all enemies, burns them" },
    { name: "Phoenix", lv: 8, ki: 26, t: "all", pow: 2.0, elem: "fire", burn: 1, fx: "phoenix", text: "A fire phoenix scorches all enemies" },
  ],
  iwao: [
    { name: "Provoke", lv: 1, ki: 5, t: "self", buff: "taunt", fx: "shield", text: "Enemies must attack Iwao for 3 turns" },
    { name: "Iron Wall", lv: 3, ki: 12, t: "allies", buff: "def", fx: "shield", text: "Party takes 40% less damage for 3 turns" },
    { name: "Quake Slam", lv: 6, ki: 16, t: "all", pow: 1.2, elem: "steel", fx: "quake", text: "Shakes the ground under all enemies" },
  ],
  hotaru: [
    { name: "Firefly Heal", lv: 1, ki: 6, t: "ally", heal: 1.0, fx: "bloom", text: "Heals one ally" },
    { name: "Thousand Fireflies", lv: 4, ki: 16, t: "allies", heal: 0.6, cleanse: 1, fx: "lotus", text: "Heals the party and clears burn and stun" },
    { name: "Light of Return", lv: 7, ki: 20, t: "dead", revive: 0.5, fx: "pillar", text: "Revives a fallen ally with half HP" },
  ],
  shiden: [
    { name: "Violet Lightning", lv: 1, ki: 8, t: "one", pow: 1.7, elem: "wind", stun: 0.4, fx: "bolt", text: "Lightning on one enemy, may stun it" },
    { name: "Storm Web", lv: 5, ki: 18, t: "all", pow: 1.2, elem: "wind", stun: 0.3, fx: "cage", text: "Lightning web on all enemies, may stun" },
  ],
};

// battle sprite: art/<img>.webp, map sprite: art/<chibi>.webp; weak = element that deals +50%
const FOE = {
  raider: { name: "Raider", img: "raider", chibi: "r-raider", hp: 40, atk: 9, def: 4, spd: 9, weak: "fire", xp: 7, gold: 6 },
  hound:  { name: "Mutant Hound", img: "dog", chibi: "r-hound", hp: 32, atk: 10, def: 3, spd: 14, weak: "wind", xp: 6, gold: 4 },
  robot:  { name: "Rusted Robot", img: "robot", chibi: "r-robot", hp: 70, atk: 11, def: 10, spd: 6, weak: "wind", xp: 10, gold: 9 },
  sniper: { name: "Sniper", img: "sniper", chibi: "r-sniper", hp: 36, atk: 14, def: 4, spd: 12, weak: "shadow", xp: 9, gold: 8 },
  toxic:  { name: "Toxic Mutant", img: "toxic", chibi: "r-toxic", hp: 75, atk: 12, def: 6, spd: 7, weak: "fire", xp: 11, gold: 8, poison: 1 },
  shade:  { name: "Shadow Ninja", img: "shade", chibi: "r-sniper", hp: 45, atk: 13, def: 5, spd: 15, weak: "light", xp: 10, gold: 9 },
  // story fights: fixed stats, no level scaling
  brute:  { name: "Toxic Brute", img: "toxic", chibi: "r-toxic", fixed: 1, big: 1.25, hp: 800, atk: 50, def: 10, spd: 7, weak: "fire", xp: 160, gold: 120, poison: 1 },
  shiden: { name: "Shiden", img: "shiden", chibi: "c-shiden", fixed: 1, hero: 1, hp: 1500, atk: 68, def: 12, spd: 18, weak: "shadow", xp: 220, gold: 0, sweep: 3 },
  mask:   { name: "Crimson Mask", img: "boss", chibi: "r-mask", fixed: 1, big: 1.35, boss: 1, hp: 2800, atk: 78, def: 16, spd: 11, weak: "light", xp: 600, gold: 400, sweep: 3, enrage: 1 },
};
const foeStats = (k, lv) => {
  const f = FOE[k]; if (f.fixed) return { hp: f.hp, atk: f.atk, def: f.def, spd: f.spd };
  return { hp: Math.round(f.hp * 1.3 * (1 + 0.3 * (lv - 1))), atk: Math.round(f.atk * 1.6 * (1 + 0.2 * (lv - 1))), def: Math.round(f.def * (1 + 0.12 * (lv - 1))), spd: f.spd };
};

const ITEMS = {
  herb:  { name: "Healing Herb", price: 20, text: "Heals 80 HP", heal: 80 },
  tonic: { name: "Ki Tonic", price: 35, text: "Restores 25 Ki", ki: 25 },
  charm: { name: "Phoenix Charm", price: 120, text: "Revives a fallen ally with half HP", revive: 0.5 },
};
const GEAR_MAX = 5, gearCost = l => Math.round(70 * Math.pow(l + 1, 1.6));

// ---- maps ----
// walk: polygons you can stand in; block: circles [x, y, r] or polygons cut out of them
// exits: [x0, y0, x1, y1, map, spawnX, spawnY, flag needed]
const MAPS = {
  village: {
    name: "Kasumi Village", img: "r-map-village", bg: "bg-village", music: "base",
    walk: [
      [[150, 420], [175, 330], [230, 300], [300, 288], [340, 262], [360, 262], [372, 295], [450, 300], [480, 330], [490, 400], [470, 445], [430, 460], [420, 480], [405, 560], [370, 595], [285, 595], [260, 560], [240, 520], [200, 510], [150, 505], [80, 500], [60, 480], [70, 455], [130, 440]],
      [[420, 470], [470, 470], [520, 555], [455, 575], [400, 560]],
      [[300, 292], [312, 245], [300, 215], [300, 185], [380, 172], [418, 182], [420, 238], [372, 252], [360, 264], [340, 264]],
      [[282, 588], [362, 588], [360, 674], [280, 674]],
      [[255, 668], [380, 668], [390, 720], [400, 800], [410, 882], [240, 882], [235, 800], [240, 720]],
    ],
    block: [[398, 345, 26]],
    exits: [[240, 862, 410, 882, "plains", 315, 22, "elder"]],
    exitLock: "Miku: I should see the Elder at the shrine first.",
  },
  plains: {
    name: "Ashen Plains", img: "r-map-plains", bg: "bg-waste", music: "base",
    walk: [
      [[255, 0], [370, 0], [372, 40], [330, 100], [300, 128], [420, 135], [470, 200], [560, 225], [600, 320], [560, 380], [565, 470], [525, 515], [560, 560], [560, 620], [530, 700], [470, 760], [425, 860], [425, 882], [250, 882], [230, 800], [180, 720], [130, 680], [70, 640], [60, 560], [80, 500], [60, 460], [62, 400], [100, 350], [80, 300], [70, 240], [100, 200], [160, 150], [230, 110], [245, 40]],
    ],
    block: [
      [[58, 395], [240, 385], [252, 450], [180, 485], [76, 474]],
      [275, 398, 24], [510, 440, 34], [452, 462, 16], [395, 302, 16], [330, 664, 28], [512, 533, 28], [482, 380, 13], [470, 740, 13], [230, 752, 13],
      [[318, 160], [392, 160], [392, 196], [318, 196]], [[508, 214], [592, 214], [592, 252], [508, 252]],
      [[106, 640], [270, 556], [284, 592], [140, 672]],
      [[70, 238], [252, 318], [252, 336], [70, 256]], [[448, 538], [562, 584], [562, 600], [448, 554]],
    ],
    exits: [[245, 0, 375, 10, "village", 320, 850], [245, 872, 430, 882, "ruins", 262, 850]],
  },
  ruins: {
    name: "Ruined Fortress", img: "r-map-ruins", bg: "bg-valley", music: "base",
    walk: [
      [[190, 882], [330, 882], [322, 762], [302, 722], [232, 722], [200, 770]],
      [[232, 724], [298, 724], [298, 640], [232, 640]],
      [[232, 650], [300, 650], [310, 690], [420, 700], [470, 680], [520, 640], [560, 600], [580, 580], [560, 520], [470, 510], [400, 522], [352, 558], [342, 572], [272, 574], [240, 562], [205, 590], [232, 620]],
      [[180, 602], [232, 572], [270, 522], [262, 480], [300, 470], [300, 420], [292, 340], [302, 300], [240, 300], [200, 330], [190, 400], [180, 470], [175, 540]],
      [[300, 425], [460, 445], [560, 470], [620, 500], [620, 588], [562, 600], [470, 512], [350, 522], [300, 482]],
      [[180, 252], [250, 232], [300, 216], [470, 226], [560, 242], [560, 292], [450, 282], [360, 272], [302, 302], [232, 302], [190, 302]],
      [[262, 180], [282, 140], [332, 115], [410, 115], [470, 140], [490, 180], [462, 220], [400, 236], [330, 236], [282, 216]],
      [[40, 360], [160, 355], [200, 380], [200, 410], [160, 420], [40, 425]],
    ],
    block: [],
    exits: [[185, 872, 335, 882, "plains", 335, 850]],
  },
};

// map people: [id, map, x, y, chibi, name, face]
const NPCS = [
  ["elder", "village", 345, 205, "r-elder", "Elder Sō"],
  ["inn", "village", 178, 432, "r-inn", "Innkeeper Fumi"],
  ["merchant", "village", 236, 340, "r-merchant", "Merchant Ona"],
  ["smith", "village", 458, 515, "r-smith", "Smith Tetsu"],
  ["hunter", "village", 300, 740, "r-hunter", "Hunter Ren"],
  ["child", "village", 300, 470, "r-child", "Little Kei"],
  ["kagari", "village", 392, 214, "c-kagari", "Kagari", "!join.kagari"],
  ["iwao", "plains", 425, 445, "c-iwao", "Iwao", "!join.iwao"],
  ["hotaru", "ruins", 100, 388, "c-hotaru", "Hotaru", "!join.hotaru"],
  ["shiden", "ruins", 330, 252, "c-shiden", "Shiden", "!join.shiden"],
  ["mask", "ruins", 372, 160, "r-mask", "Crimson Mask", "!beat.mask"],
];
// chests: [id, map, x, y, contents]
const CHESTS = [
  ["c1", "village", 470, 330, { herb: 2 }], ["c2", "plains", 120, 530, { gold: 60 }], ["c3", "plains", 560, 300, { tonic: 2 }],
  ["c4", "plains", 300, 820, { charm: 1 }], ["c5", "ruins", 600, 545, { gold: 150, tonic: 1 }], ["c6", "ruins", 520, 260, { herb: 3, charm: 1 }],
];
// roaming groups: [map, x, y, leader, level range, group size range, pool]
const SPAWNS = {
  plains: [[330, 220, "raider", [1, 2], [1, 2], ["raider"]], [180, 380, "hound", [1, 3], [2, 3], ["hound"]], [420, 560, "raider", [2, 4], [2, 3], ["raider", "hound"]],
    [210, 640, "hound", [3, 4], [2, 3], ["hound"]], [470, 300, "raider", [3, 5], [2, 3], ["raider", "hound"]], [350, 760, "raider", [4, 5], [3, 3], ["raider", "hound"]]],
  ruins: [[260, 800, "robot", [5, 6], [2, 3], ["robot", "toxic"]], [430, 630, "sniper", [5, 7], [2, 3], ["sniper", "robot"]], [240, 420, "toxic", [6, 7], [2, 3], ["toxic", "shade"]],
    [520, 500, "shade", [6, 8], [3, 3], ["shade", "sniper"]], [430, 260, "robot", [7, 8], [3, 4], ["robot", "shade", "sniper"]]],
};
// fights that story people start
const STORY_FIGHT = {
  iwao: { foes: [["raider", 3], ["raider", 3], ["hound", 3]], bg: "bg-waste", noFlee: 1 },
  hotaru: { foes: [["brute", 6], ["toxic", 5]], bg: "bg-valley", noFlee: 1 },
  shiden: { foes: [["shiden", 8]], bg: "bg-arena", noFlee: 1 },
  mask: { foes: [["mask", 10], ["shade", 8], ["shade", 8]], bg: "bg-arena", noFlee: 1 },
};
