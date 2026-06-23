/**
 * Player — 勇者属性、装备与背包
 */
class Player {
  /** 初始属性（与参考图一致：HP1000，攻防各100，已装备神圣剑盾） */
  static DEFAULT = {
    hp: 1000,
    maxHp: 1000,
    atk: 50,
    def: 50,
    gold: 0,
    keys: { yellow: 0, blue: 0, red: 0 },
    equipment: { weapon: '神圣剑', armor: '神圣盾' },
    x: 5,
    y: 9
  };

  static EQUIP_BONUS = {
    '神圣剑': { atk: 50 },
    '神圣盾': { def: 50 }
  };

  constructor(data) {
    const d = data || Player.DEFAULT;
    this.hp = d.hp;
    this.maxHp = d.maxHp;
    this.atk = d.atk;
    this.def = d.def;
    this.gold = d.gold;
    this.keys = { ...d.keys };
    this.equipment = {
      weapon: (d.equipment && d.equipment.weapon) || Player.DEFAULT.equipment.weapon,
      armor: (d.equipment && d.equipment.armor) || Player.DEFAULT.equipment.armor
    };
    this.x = d.x;
    this.y = d.y;
  }

  getTotalAtk() {
    let total = this.atk;
    const w = this.equipment.weapon;
    if (w && Player.EQUIP_BONUS[w]) total += Player.EQUIP_BONUS[w].atk || 0;
    return total;
  }

  getTotalDef() {
    let total = this.def;
    const a = this.equipment.armor;
    if (a && Player.EQUIP_BONUS[a]) total += Player.EQUIP_BONUS[a].def || 0;
    return total;
  }

  /** 供战斗模拟使用的有效属性 */
  getCombatStats() {
    return { hp: this.hp, atk: this.getTotalAtk(), def: this.getTotalDef() };
  }

  toJSON() {
    return {
      hp: this.hp,
      maxHp: this.maxHp,
      atk: this.atk,
      def: this.def,
      gold: this.gold,
      keys: { ...this.keys },
      equipment: { ...this.equipment },
      x: this.x,
      y: this.y
    };
  }

  applyCombatResult(hpAfter, goldEarned) {
    this.hp = hpAfter;
    this.gold += goldEarned;
  }

  addKey(color, amount = 1) {
    this.keys[color] = (this.keys[color] || 0) + amount;
  }

  useKey(color) {
    if (this.keys[color] > 0) {
      this.keys[color]--;
      return true;
    }
    return false;
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  increaseMaxHp(amount) {
    this.maxHp += amount;
    this.hp += amount;
  }

  equipWeapon(name) {
    this.equipment.weapon = name;
  }

  equipArmor(name) {
    this.equipment.armor = name;
  }

  isDead() {
    return this.hp <= 0;
  }

  reset() {
    const d = Player.DEFAULT;
    this.hp = d.hp;
    this.maxHp = d.maxHp;
    this.atk = d.atk;
    this.def = d.def;
    this.gold = d.gold;
    this.keys = { ...d.keys };
    this.equipment = { ...d.equipment };
    this.x = d.x;
    this.y = d.y;
  }
}
