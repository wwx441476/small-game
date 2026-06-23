/**
 * MainScene — 主场景
 * 格子移动、楼层切换、地图渲染、战斗/门/道具/商店交互
 */
class MainScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainScene' });
  }

  /** 图块类型常量 */
  static TILE = {
    FLOOR: 0,
    WALL: 1,
    DOOR_YELLOW: 2,
    DOOR_BLUE: 3,
    DOOR_RED: 4,
    STAIR_UP: 5,
    STAIR_DOWN: 6,
    FAKE_WALL: 7,
    SHOP: 8
  };

  /** 门与钥匙颜色映射 */
  static DOOR_KEY = {
    [MainScene.TILE.DOOR_YELLOW]: 'yellow',
    [MainScene.TILE.DOOR_BLUE]: 'blue',
    [MainScene.TILE.DOOR_RED]: 'red'
  };

  /** 图块贴图键名 */
  static TILE_SPRITE = {
    0: 'tile_floor',
    1: 'tile_wall',
    2: 'tile_door_yellow',
    3: 'tile_door_blue',
    4: 'tile_door_red',
    5: 'tile_stairs_up',
    6: 'tile_stairs_down',
    7: 'tile_fake_wall',
    8: 'tile_shop'
  };

  preload() {
    // 使用相对页面路径加载资源（扩展页面内最可靠）
    const base = new URL('./assets/', window.location.href).href;

    const loadImg = (key, path) => this.load.image(key, base + path);

    loadImg('tile_floor', 'tiles/floor.png');
    loadImg('tile_wall', 'tiles/wall.png');
    loadImg('tile_door_yellow', 'tiles/door_yellow.png');
    loadImg('tile_door_blue', 'tiles/door_blue.png');
    loadImg('tile_door_red', 'tiles/door_red.png');
    loadImg('tile_stairs_up', 'tiles/stairs_up.png');
    loadImg('tile_stairs_down', 'tiles/stairs_down.png');
    loadImg('tile_fake_wall', 'tiles/fake_wall.png');
    loadImg('tile_shop', 'tiles/shop.png');

    const sprites = ['hero', 'slime', 'slime_red', 'bat', 'skeleton', 'guard', 'knight', 'boss',
      'yellow_key', 'blue_key', 'red_key', 'red_potion', 'blue_potion', 'yellow_potion',
      'red_gem', 'blue_gem', 'sacred_sword', 'sacred_shield', 'earthquake', 'flyer'];
    sprites.forEach(s => loadImg('spr_' + s, 'sprites/' + s + '.png'));

    this.load.audio('snd_door', base + 'audio/door.wav');
    this.load.audio('snd_battle', base + 'audio/battle.wav');
    this.load.audio('snd_upgrade', base + 'audio/upgrade.wav');
    this.load.audio('snd_win', base + 'audio/win.wav');

    for (let f = 1; f <= 5; f++) {
      const pad = String(f).padStart(2, '0');
      this.load.json('map_' + f, base + 'maps/floor_' + pad + '.json');
    }

    this.load.on('loaderror', (file) => {
      console.error('[Magic Tower] 资源加载失败:', file.key, file.url);
    });
  }

  /** 贴图是否可用（避免 drawImage null 崩溃） */
  hasTexture(key) {
    if (!this.textures || !this.textures.exists(key)) return false;
    try {
      const img = this.textures.get(key).getSourceImage();
      return !!(img && img.width > 0);
    } catch (e) {
      return false;
    }
  }

  safeTexture(key, fallback) {
    if (this.hasTexture(key)) return key;
    if (fallback && this.hasTexture(fallback)) return fallback;
    return key;
  }

  create() {
    this.TILE_SIZE = 48;
    this.MAP_W = 11;
    this.MAP_H = 11;
    this.MAX_FLOOR = 50;
    this.DEMO_MAX_MAP = 5;
    this.sceneReady = false;
    this.moving = false;
    this.inShop = false;
    this.lastFacing = { dx: 0, dy: -1 };
    this.tileSprites = [];
    this.entitySprites = new Map();
    this.sounds = {};

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
    }

    this.setupAudioUnlock();
    this.initGame();
  }

  async initGame() {
    try {
      this.saveData = await SaveManager.load();
      this.player = new Player(this.saveData.player);
      this.currentFloor = this.saveData.floor || 1;
      this.floorStates = this.saveData.floorStates || {};

      const audioKeys = {
        door: 'snd_door',
        battle: 'snd_battle',
        upgrade: 'snd_upgrade',
        win: 'snd_win'
      };
      for (const [name, key] of Object.entries(audioKeys)) {
        if (this.cache.audio.exists(key)) {
          this.sounds[name] = this.sound.add(key);
        }
      }

      this.setupShop();

      const required = ['tile_floor', 'tile_wall', 'spr_hero'];
      for (const key of required) {
        if (!this.hasTexture(key)) {
          throw new Error('贴图加载失败: ' + key + '，请确认 assets 目录完整');
        }
      }

      await this.loadFloor(this.currentFloor);
      this.sceneReady = true;
      this.updateUI('欢迎来到魔塔！方向键移动，撞怪战斗。');
    } catch (err) {
      console.error('MainScene create error:', err);
      if (window.MagicTowerUI) {
        window.MagicTowerUI.showBootError('场景初始化失败: ' + err.message);
      }
    }
  }

  /** 点击画面解锁浏览器音频 */
  setupAudioUnlock() {
    const unlock = () => {
      if (this.sound && this.sound.locked) {
        this.sound.unlock();
      }
      if (this.saveData) {
        this.saveData.unlockedAudio = true;
      }
      window.MagicTowerUI.hideAudioHint();
    };
    this.input.on('pointerdown', unlock);
    document.addEventListener('click', unlock, { once: true });
  }

  playSound(name) {
    if (this.sound.locked) return;
    const s = this.sounds[name];
    if (s) s.play();
  }

  setupShop() {
    this.shop = new Shop(this.player, (type) => {
      this.playSound('upgrade');
      this.updateUI('购买了 ' + type + ' 升级');
      this.autoSave('shop');
    });
  }

  /** 加载指定楼层（合并存档状态） */
  async loadFloor(floorNum) {
    if (floorNum < 1 || floorNum > this.MAX_FLOOR) return;

    this.currentFloor = floorNum;
    this.clearMap();

    if (floorNum > this.DEMO_MAX_MAP) {
      this.mapData = this.buildEmptyFloor(floorNum);
    } else {
      const cacheKey = 'map_' + floorNum;
      const raw = this.cache.json.get(cacheKey);
      if (!raw) {
        throw new Error('地图数据未加载: floor_' + String(floorNum).padStart(2, '0') + '.json');
      }
      this.mapData = Phaser.Utils.Objects.DeepCopy(raw);
    }

    // 合并该层存档（校验数据，避免旧存档导致贴图崩溃）
    const saved = this.floorStates[floorNum];
    if (saved) {
      if (saved.tiles && saved.tiles.length === this.MAP_W * this.MAP_H) {
        this.mapData.tiles = saved.tiles.map(t => {
          const n = Number(t);
          return MainScene.TILE_SPRITE[n] !== undefined ? n : MainScene.TILE.FLOOR;
        });
      }
      if (saved.entities) {
        this.mapData.entities = JSON.parse(JSON.stringify(saved.entities)).filter(ent => {
          if (ent.type === 'monster') return !!Monster.TYPES[ent.subtype];
          if (ent.type === 'item') return !!Item.TYPES[ent.subtype];
          return false;
        });
      }
    }

    this.renderMap();

    // 玩家位置：楼梯传送 > 存档层内坐标 > 默认出生点
    if (this._pendingEntry) {
      this.player.x = this._pendingEntry.x;
      this.player.y = this._pendingEntry.y;
      this._pendingEntry = null;
    } else if (saved && saved.playerPos) {
      this.player.x = saved.playerPos.x;
      this.player.y = saved.playerPos.y;
    } else if (this.mapData.playerStart) {
      this.player.x = this.mapData.playerStart.x;
      this.player.y = this.mapData.playerStart.y;
    }

    this.placeHero();
    this.updateUI();
    this.autoSave('floor');
  }

  /** 6-50 层占位空地图（楼梯可继续互通） */
  buildEmptyFloor(floor) {
    const w = this.MAP_W;
    const h = this.MAP_H;
    const tiles = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const border = x === 0 || y === 0 || x === w - 1 || y === h - 1;
        tiles.push(border ? 1 : 0);
      }
    }
    const idx = (y, x) => y * w + x;
    const set = (x, y, v) => { tiles[y * w + x] = v; };
    if (floor < this.MAX_FLOOR) set(5, 2, 5);
    if (floor > 1) set(5, 8, 6);
    return {
      floor,
      width: w,
      height: h,
      tiles,
      entities: [],
      playerStart: { x: 5, y: 9 },
      stairUp: floor < this.MAX_FLOOR ? { x: 5, y: 2, toFloor: floor + 1, toX: 5, toY: 9 } : null,
      stairDown: floor > 1 ? { x: 5, y: 8, toFloor: floor - 1, toX: 5, toY: 9 } : null
    };
  }

  clearMap() {
    this.tileSprites.forEach(s => s.destroy());
    this.tileSprites = [];
    this.entitySprites.forEach(s => s.destroy());
    this.entitySprites.clear();
    if (this.heroSprite) this.heroSprite.destroy();
  }

  tileIndex(x, y) {
    return y * this.MAP_W + x;
  }

  getTile(x, y) {
    if (x < 0 || y < 0 || x >= this.MAP_W || y >= this.MAP_H) return MainScene.TILE.WALL;
    const tile = this.mapData.tiles[this.tileIndex(x, y)];
    if (tile === undefined || MainScene.TILE_SPRITE[tile] === undefined) {
      return MainScene.TILE.FLOOR;
    }
    return tile;
  }

  setTile(x, y, tile) {
    this.mapData.tiles[this.tileIndex(x, y)] = tile;
    const spr = this.tileSprites[this.tileIndex(x, y)];
    if (spr) spr.setTexture(this.safeTexture(MainScene.TILE_SPRITE[tile], 'tile_floor'));
  }

  renderMap() {
    const ts = this.TILE_SIZE;
    for (let y = 0; y < this.MAP_H; y++) {
      for (let x = 0; x < this.MAP_W; x++) {
        const tile = this.getTile(x, y);
        const key = this.safeTexture(MainScene.TILE_SPRITE[tile] || 'tile_floor', 'tile_floor');
        const spr = this.add.image(x * ts + ts / 2, y * ts + ts / 2, key);
        spr.setDisplaySize(ts, ts);
        this.tileSprites.push(spr);
      }
    }

    this.mapData.entities.forEach(ent => this.renderEntity(ent));
  }

  renderEntity(ent) {
    let key;
    if (ent.type === 'monster') {
      const m = Monster.TYPES[ent.subtype];
      if (!m) return;
      key = 'spr_' + m.sprite;
    } else if (ent.type === 'item') {
      const i = Item.TYPES[ent.subtype];
      if (!i) return;
      key = 'spr_' + i.sprite;
    } else return;

    key = this.safeTexture(key, 'tile_floor');
    if (!this.hasTexture(key)) return;

    const ts = this.TILE_SIZE;
    const spr = this.add.image(ent.x * ts + ts / 2, ent.y * ts + ts / 2, key);
    spr.setDisplaySize(ts, ts);
    this.entitySprites.set(ent.id, spr);
  }

  placeHero() {
    const ts = this.TILE_SIZE;
    const key = this.safeTexture('spr_hero', 'tile_floor');
    if (this.heroSprite) {
      this.heroSprite.setTexture(key);
      this.heroSprite.setPosition(this.player.x * ts + ts / 2, this.player.y * ts + ts / 2);
    } else {
      this.heroSprite = this.add.image(
        this.player.x * ts + ts / 2,
        this.player.y * ts + ts / 2,
        key
      );
      this.heroSprite.setDisplaySize(ts, ts);
      this.heroSprite.setDepth(10);
    }
  }

  getEntityAt(x, y) {
    return this.mapData.entities.find(e => e.x === x && e.y === y);
  }

  removeEntity(ent) {
    const idx = this.mapData.entities.indexOf(ent);
    if (idx >= 0) this.mapData.entities.splice(idx, 1);
    const spr = this.entitySprites.get(ent.id);
    if (spr) {
      spr.destroy();
      this.entitySprites.delete(ent.id);
    }
  }

  updateUI(message) {
    if (window.MagicTowerUI) {
      const preview = this.getMonsterPreview();
      window.MagicTowerUI.update(this.player, this.currentFloor, message, preview);
    }
  }

  /** 获取相邻方向上的怪物信息（用于右侧面板预览） */
  getMonsterPreview() {
    const dirs = [];
    if (this.lastFacing.dx !== 0 || this.lastFacing.dy !== 0) {
      dirs.push(this.lastFacing);
    }
    dirs.push({ dx: 0, dy: -1 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 1, dy: 0 });

    for (const { dx, dy } of dirs) {
      const ent = this.getEntityAt(this.player.x + dx, this.player.y + dy);
      if (ent && ent.type === 'monster') {
        const m = ent.hp !== undefined
          ? Monster.fromSaved(ent.subtype, ent.hp)
          : new Monster(ent.subtype);
        return { typeId: ent.subtype, name: m.name, hp: m.hp, atk: m.atk, def: m.def };
      }
    }
    return null;
  }

  /** 自动存档 */
  autoSave(reason) {
    this.floorStates[this.currentFloor] = {
      tiles: this.mapData.tiles.slice(),
      entities: JSON.parse(JSON.stringify(this.mapData.entities)),
      playerPos: { x: this.player.x, y: this.player.y }
    };
    this.saveData.floor = this.currentFloor;
    this.saveData.player = this.player.toJSON();
    this.saveData.floorStates = this.floorStates;
    SaveManager.save(this.saveData);
  }

  /** 游戏重置 */
  resetGame() {
    SaveManager.clear();
    this.saveData = SaveManager.getDefaultSave();
    this.floorStates = {};
    this.player.reset();
    this.currentFloor = 1;
    this._pendingEntry = null;
    this.loadFloor(1);
    this.updateUI('勇者阵亡，游戏重置！');
  }

  update() {
    if (!this.sceneReady || !this.cursors || this.moving || this.inShop) return;

    let dx = 0, dy = 0;
    if (Phaser.Input.Keyboard.JustDown(this.cursors.left)) dx = -1;
    else if (Phaser.Input.Keyboard.JustDown(this.cursors.right)) dx = 1;
    else if (Phaser.Input.Keyboard.JustDown(this.cursors.up)) dy = -1;
    else if (Phaser.Input.Keyboard.JustDown(this.cursors.down)) dy = 1;

    if (dx !== 0 || dy !== 0) {
      this.lastFacing = { dx, dy };
      this.tryMove(dx, dy);
    }
  }

  /**
   * 尝试移动一格（禁止斜走）
   */
  tryMove(dx, dy) {
    const nx = this.player.x + dx;
    const ny = this.player.y + dy;
    const tile = this.getTile(nx, ny);
    const entity = this.getEntityAt(nx, ny);

    // 实体：怪物
    if (entity && entity.type === 'monster') {
      this.fightMonster(entity, nx, ny);
      return;
    }

    // 实体：道具（先移动到格子再拾取）
    if (entity && entity.type === 'item') {
      if (!this.canWalkOnto(tile, nx, ny)) return;
      this.player.x = nx;
      this.player.y = ny;
      this.placeHero();
      this.pickupItem(entity);
      return;
    }

    if (!this.canWalkOnto(tile, nx, ny)) return;

    // 开门：走到门格子上消耗钥匙
    if (tile >= MainScene.TILE.DOOR_YELLOW && tile <= MainScene.TILE.DOOR_RED) {
      const color = MainScene.DOOR_KEY[tile];
      if (!this.player.useKey(color)) {
        this.updateUI('缺少' + (color === 'yellow' ? '黄' : color === 'blue' ? '蓝' : '红') + '钥匙，无法开门');
        return;
      }
      this.setTile(nx, ny, MainScene.TILE.FLOOR);
      this.playSound('door');
    }

    // 楼梯
    if (tile === MainScene.TILE.STAIR_UP) {
      this.useStair('up', nx, ny);
      return;
    }
    if (tile === MainScene.TILE.STAIR_DOWN) {
      this.useStair('down', nx, ny);
      return;
    }

    // 商店格
    if (tile === MainScene.TILE.SHOP) {
      this.openShop();
    }

    this.player.x = nx;
    this.player.y = ny;
    this.placeHero();
    this.autoSave('move');
  }

  /** 判断是否可走向目标格（不含门/怪，门单独处理） */
  canWalkOnto(tile, x, y) {
    if (x < 0 || y < 0 || x >= this.MAP_W || y >= this.MAP_H) return false;
    if (tile === MainScene.TILE.WALL) return false;
    if (tile >= MainScene.TILE.DOOR_YELLOW && tile <= MainScene.TILE.DOOR_RED) return true; // 有钥匙才能开
  if (tile === MainScene.TILE.FAKE_WALL) return true;
    return true;
  }

  fightMonster(entity, nx, ny) {
    const monster = entity.hp !== undefined
      ? Monster.fromSaved(entity.subtype, entity.hp)
      : new Monster(entity.subtype);

    const result = Monster.simulate(this.player, monster);
    if (!result.canWin) {
      this.updateUI('无法击败 ' + monster.name + '，攻击不足或生命不够');
      return;
    }

    this.playSound('battle');
    this.player.x = nx;
    this.player.y = ny;
    this.player.applyCombatResult(result.hpAfter, result.gold);
    this.removeEntity(entity);
    this.placeHero();

    if (this.player.isDead()) {
      this.resetGame();
      return;
    }

    this.updateUI('击败 ' + monster.name + '，获得 ' + result.gold + ' 金币');
    this.autoSave('combat');

    if (entity.subtype === 'boss' && this.currentFloor === 5) {
      this.playSound('win');
      this.updateUI('击败 Boss！测试层通关！继续探索 6-50 层…');
    }
  }

  pickupItem(entity) {
    const effect = Item.apply(entity.subtype, this.player);
    this.removeEntity(entity);

    if (effect.earthquake) {
      this.applyEarthquake();
    }
    if (effect.fly) {
      this.applyFly();
      this.autoSave('item');
      return;
    }

    this.updateUI(effect.message);
    this.autoSave('item');
  }

  /** 地震卷轴：炸开当前层所有真墙 */
  applyEarthquake() {
    for (let y = 0; y < this.MAP_H; y++) {
      for (let x = 0; x < this.MAP_W; x++) {
        if (this.getTile(x, y) === MainScene.TILE.WALL) {
          this.setTile(x, y, MainScene.TILE.FLOOR);
        }
      }
    }
    this.updateUI('地震卷轴：所有墙壁已被炸开！');
  }

  /** 对称飞行器：传送到对称楼层 */
  applyFly() {
    const target = Item.symmetricFloor(this.currentFloor);
    const clamped = Math.max(1, Math.min(this.MAX_FLOOR, target));
    this._pendingEntry = { x: 5, y: 9 };
    this.loadFloor(clamped);
    this.updateUI('飞行器将你传送到第 ' + clamped + ' 层（对称楼层）');
  }

  useStair(direction, x, y) {
    const link = direction === 'up' ? this.mapData.stairUp : this.mapData.stairDown;
    if (!link) {
      this.updateUI('无法使用该楼梯');
      return;
    }
    this._pendingEntry = { x: link.toX, y: link.toY };
    this.player.x = x;
    this.player.y = y;
    this.autoSave('floor');
    this.loadFloor(link.toFloor);
    this.updateUI('来到第 ' + link.toFloor + ' 层');
  }

  openShop() {
    this.inShop = true;
    window.MagicTowerUI.showShop({
      getPlayer: () => this.shop.getPlayer(),
      buyAtk: () => {
        if (this.shop.buyAtk()) this.updateUI();
      },
      buyDef: () => {
        if (this.shop.buyDef()) this.updateUI();
      },
      buyHp: () => {
        if (this.shop.buyHp()) this.updateUI();
      }
    });
    const closeBtn = document.getElementById('shop-close');
    const onClose = () => {
      this.inShop = false;
      window.MagicTowerUI.hideShop();
      closeBtn.removeEventListener('click', onClose);
    };
    closeBtn.addEventListener('click', onClose);
  }
}
