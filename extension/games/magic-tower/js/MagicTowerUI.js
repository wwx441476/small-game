/**
 * 魔塔 UI — 三栏布局：左状态 / 中地图 / 右装备+怪物
 */
window.MagicTowerUI = {
  update(player, floor, message, monsterPreview) {
    const pad = String(floor).padStart(2, '0');
    document.getElementById('ui-floor').textContent = pad;
    document.getElementById('ui-hp').textContent = player.hp;
    document.getElementById('ui-atk').textContent = player.getTotalAtk();
    document.getElementById('ui-def').textContent = player.getTotalDef();
    document.getElementById('ui-gold').textContent = player.gold;
    document.getElementById('ui-yellow').textContent = player.keys.yellow;
    document.getElementById('ui-blue').textContent = player.keys.blue;
    document.getElementById('ui-red').textContent = player.keys.red;

    const weaponEl = document.getElementById('ui-weapon');
    const armorEl = document.getElementById('ui-armor');
    if (player.equipment.weapon) {
      weaponEl.textContent = player.equipment.weapon;
      weaponEl.classList.remove('empty');
    } else {
      weaponEl.textContent = '无';
      weaponEl.classList.add('empty');
    }
    if (player.equipment.armor) {
      armorEl.textContent = player.equipment.armor;
      armorEl.classList.remove('empty');
    } else {
      armorEl.textContent = '无';
      armorEl.classList.add('empty');
    }

    if (message) {
      document.getElementById('message-box').textContent = message;
    }

    this.updateMonsterPreview(monsterPreview);
  },

  updateMonsterPreview(monster) {
    const nameEl = document.getElementById('monster-name');
    const hpEl = document.getElementById('ui-m-hp');
    const atkEl = document.getElementById('ui-m-atk');
    const defEl = document.getElementById('ui-m-def');

    if (!monster) {
      nameEl.textContent = '怪物名字';
      hpEl.textContent = '—';
      atkEl.textContent = '—';
      defEl.textContent = '—';
      return;
    }

    nameEl.textContent = monster.name || monster.typeId;
    hpEl.textContent = monster.hp;
    atkEl.textContent = monster.atk;
    defEl.textContent = monster.def;
  },

  showShop(onBuy) {
    const modal = document.getElementById('shop-modal');
    modal.classList.add('open');
    const refresh = () => {
      const p = onBuy.getPlayer();
      document.getElementById('shop-atk').disabled = p.gold < 25;
      document.getElementById('shop-def').disabled = p.gold < 25;
      document.getElementById('shop-hp').disabled = p.gold < 25;
    };
    refresh();
    document.getElementById('shop-atk').onclick = () => { onBuy.buyAtk(); refresh(); };
    document.getElementById('shop-def').onclick = () => { onBuy.buyDef(); refresh(); };
    document.getElementById('shop-hp').onclick = () => { onBuy.buyHp(); refresh(); };
    document.getElementById('shop-close').onclick = () => modal.classList.remove('open');
  },

  hideShop() {
    document.getElementById('shop-modal').classList.remove('open');
  },

  hideAudioHint() {
    document.getElementById('audio-hint').classList.add('hidden');
  },

  showBootError(msg) {
    const el = document.getElementById('boot-error');
    if (el) {
      el.textContent = msg;
      el.classList.add('visible');
    }
  }
};
