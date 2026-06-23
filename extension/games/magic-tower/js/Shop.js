/**
 * Shop — 商店升级逻辑
 * 消耗金币提升攻击/防御/生命上限
 */
class Shop {
  static PRICES = {
    atk: 25,
    def: 25,
    hp: 25
  };

  static BONUSES = {
    atk: 2,
    def: 4,
    hp: 200
  };

  constructor(player, onPurchase) {
    this.player = player;
    this.onPurchase = onPurchase || (() => {});
  }

  getPlayer() {
    return this.player;
  }

  canAfford(type) {
    return this.player.gold >= Shop.PRICES[type];
  }

  buyAtk() {
    if (!this.canAfford('atk')) return false;
    this.player.gold -= Shop.PRICES.atk;
    this.player.atk += Shop.BONUSES.atk;
    this.onPurchase('atk');
    return true;
  }

  buyDef() {
    if (!this.canAfford('def')) return false;
    this.player.gold -= Shop.PRICES.def;
    this.player.def += Shop.BONUSES.def;
    this.onPurchase('def');
    return true;
  }

  buyHp() {
    if (!this.canAfford('hp')) return false;
    this.player.gold -= Shop.PRICES.hp;
    this.player.increaseMaxHp(Shop.BONUSES.hp);
    this.onPurchase('hp');
    return true;
  }
}
