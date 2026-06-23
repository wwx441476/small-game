/**
 * Monster — 怪物与战斗公式
 * 勇者伤害 = max(1, 勇者攻击 - 怪物防御)
 * 怪物伤害 = max(1, 怪物攻击 - 勇者防御)
 */
class Monster {
  static TYPES = {
    slime:     { name: '绿史莱姆', atk: 20,  def: 1,  hp: 1,   gold: 1,  sprite: 'slime' },
    slime_red: { name: '红史莱姆', atk: 25,  def: 2,  hp: 2,   gold: 2,  sprite: 'slime_red' },
    bat:       { name: '小蝙蝠',   atk: 30,  def: 3,  hp: 3,   gold: 2,  sprite: 'bat' },
    skeleton:  { name: '骷髅',     atk: 45,  def: 5,  hp: 10,  gold: 5,  sprite: 'skeleton' },
    guard:     { name: '骷髅队长', atk: 60,  def: 8,  hp: 15,  gold: 8,  sprite: 'guard' },
    knight:    { name: '骑士',     atk: 100, def: 15, hp: 30,  gold: 15, sprite: 'knight' },
    boss:      { name: '魔龙',     atk: 200, def: 30, hp: 100, gold: 50, sprite: 'boss' }
  };

  constructor(typeId) {
    const t = Monster.TYPES[typeId];
    if (!t) throw new Error('未知怪物: ' + typeId);
    this.typeId = typeId;
    this.name = t.name;
    this.atk = t.atk;
    this.def = t.def;
    this.hp = t.hp;
    this.gold = t.gold;
    this.sprite = t.sprite;
  }

  static fromSaved(typeId, hp) {
    const m = new Monster(typeId);
    if (hp !== undefined) m.hp = hp;
    return m;
  }

  static simulate(player, monster) {
    const stats = player.getCombatStats ? player.getCombatStats() : player;
    let pHp = stats.hp;
    let mHp = monster.hp;
    const pDmg = Math.max(1, stats.atk - monster.def);
    const mDmg = Math.max(1, monster.atk - stats.def);

    while (mHp > 0 && pHp > 0) {
      mHp -= pDmg;
      if (mHp <= 0) break;
      pHp -= mDmg;
    }

    const canWin = mHp <= 0 && pHp > 0;
    return {
      canWin,
      hpAfter: canWin ? pHp : 0,
      gold: canWin ? monster.gold : 0,
      hpCost: stats.hp - (canWin ? pHp : 0)
    };
  }

  static previewDamage(player, monster) {
    const r = Monster.simulate(player, monster);
    if (!r.canWin) return Infinity;
    return player.hp - r.hpAfter;
  }
}
