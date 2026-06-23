/**
 * Item — 道具定义与使用效果
 */
class Item {
  static TYPES = {
    yellow_key:    { kind: 'key',   color: 'yellow', sprite: 'yellow_key' },
    blue_key:      { kind: 'key',   color: 'blue',   sprite: 'blue_key' },
    red_key:       { kind: 'key',   color: 'red',    sprite: 'red_key' },
    red_potion:    { kind: 'potion', heal: 200,  sprite: 'red_potion' },
    blue_potion:   { kind: 'potion', heal: 500,  sprite: 'blue_potion' },
    yellow_potion: { kind: 'potion', heal: 1000, sprite: 'yellow_potion' },
    red_gem:       { kind: 'gem',   atk: 3,   sprite: 'red_gem' },
    blue_gem:      { kind: 'gem',   def: 3,   sprite: 'blue_gem' },
    sacred_sword:  { kind: 'equip', slot: 'weapon', name: '神圣剑', atk: 50, sprite: 'sacred_sword' },
    sacred_shield: { kind: 'equip', slot: 'armor',  name: '神圣盾', def: 50, sprite: 'sacred_shield' },
    earthquake:    { kind: 'scroll', effect: 'earthquake', sprite: 'earthquake' },
    flyer:         { kind: 'scroll', effect: 'fly',        sprite: 'flyer' }
  };

  constructor(typeId) {
    const t = Item.TYPES[typeId];
    if (!t) throw new Error('未知道具: ' + typeId);
    this.typeId = typeId;
    this.def = t;
    this.sprite = t.sprite;
  }

  static apply(typeId, player) {
    const t = Item.TYPES[typeId];
    if (!t) return { message: '未知道具' };

    switch (t.kind) {
      case 'key':
        player.addKey(t.color);
        return { message: `获得${t.color === 'yellow' ? '黄' : t.color === 'blue' ? '蓝' : '红'}钥匙` };
      case 'potion':
        player.heal(t.heal);
        return { message: `恢复 ${t.heal} 生命` };
      case 'gem':
        if (t.atk) player.atk += t.atk;
        if (t.def) player.def += t.def;
        return { message: t.atk ? `攻击 +${t.atk}` : `防御 +${t.def}` };
      case 'equip':
        if (t.slot === 'weapon') player.equipWeapon(t.name);
        else player.equipArmor(t.name);
        return { message: `装备 ${t.name}` };
      case 'buff':
        if (t.atk) player.atk += t.atk;
        if (t.def) player.def += t.def;
        return { message: t.atk ? `攻击 +${t.atk}` : `防御 +${t.def}` };
      case 'scroll':
        if (t.effect === 'earthquake') return { message: '地震！所有墙壁被炸开', earthquake: true };
        if (t.effect === 'fly') return { message: '对称飞行器启动', fly: true };
        break;
    }
    return { message: '使用道具' };
  }

  static symmetricFloor(floor) {
    return 51 - floor;
  }
}
