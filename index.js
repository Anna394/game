// ===== Настройки поля =====
var WIDTH = 40; // клеток по X
var HEIGHT = 24; // клеток по Y
var TILE = 25; // размер клетки в px

// Игрок (боевые параметры храним отдельно от карты)
var player = { x: 0, y: 0, hp: 100, maxHp: 100, dmg: 10 };

var enemies = []; // { x, y, hp, maxHp, dmg, id }
var ENEMY_HP = 40;
var ENEMY_DMG = 8;

// ===== Слои карты =====
// terrain[y][x] ∈ {'W','.'} — стены/пол
// entity[y][x]  ∈ {null,'P','E','SW','HP'} — сущности поверх террейна
var terrain = [];
var entity = [];

// ===== Словари классов для рендера =====
var CLASS_TERRAIN = { W: "tile tileW", ".": "tile" };
var CLASS_ENTITY = {
  P: "tile tileP",
  E: "tile tileE",
  SW: "tile tileSW",
  HP: "tile tileHP",
};

var DIRS = [
  { dx: 0, dy: -1 }, // вверх
  { dx: 1, dy: 0 }, // вправо
  { dx: 0, dy: 1 }, // вниз
  { dx: -1, dy: 0 }, // влево
];

// ===== Инициализация слоёв =====
for (var y = 0; y < HEIGHT; y++) {
  var rowT = [];
  var rowE = [];
  for (var x = 0; x < WIDTH; x++) {
    rowT.push("W"); // по умолчанию всё — стены
    rowE.push(null); // сущностей пока нет
  }
  terrain.push(rowT);
  entity.push(rowE);
}

// ===== Утилиты =====
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function isWalkable(x, y) {
  if (y < 0 || y >= HEIGHT || x < 0 || x >= WIDTH) return false;
  return terrain[y][x] === "." && entity[y][x] == null;
}

// ===== Генерация помещений =====
function carveRoom(x, y, w, h) {
  var x2 = Math.min(x + w - 1, WIDTH - 2);
  var y2 = Math.min(y + h - 1, HEIGHT - 2);
  if (x > WIDTH - 2 || y > HEIGHT - 2) return;

  for (var j = y; j <= y2; j++) {
    for (var i = x; i <= x2; i++) {
      terrain[j][i] = ".";
    }
  }
}

function generateRandomRooms() {
  var count = randInt(5, 10);
  for (var k = 0; k < count; k++) {
    var w = randInt(3, 8);
    var h = randInt(3, 8);
    var x = randInt(1, WIDTH - 2);
    var y = randInt(1, HEIGHT - 2);
    carveRoom(x, y, w, h);
  }
}

// ===== Коридоры «на всю карту» (1 клетка шириной) =====
function carveHLine(y) {
  if (y < 0 || y >= HEIGHT) return;
  for (var x = 0; x < WIDTH; x++) terrain[y][x] = ".";
}
function carveVLine(x) {
  if (x < 0 || x >= WIDTH) return;
  for (var y = 0; y < HEIGHT; y++) terrain[y][x] = ".";
}
function generateCorridors() {
  var hCount = randInt(3, 5),
    vCount = randInt(3, 5);
  for (var i = 0; i < hCount; i++) carveHLine(randInt(0, HEIGHT - 1));
  for (var j = 0; j < vCount; j++) carveVLine(randInt(0, WIDTH - 1));
}

// ===== Поиск пустой клетки по террейну и сущностям =====
function findRandomEmptyCell() {
  var empty = [];
  for (var y = 0; y < HEIGHT; y++) {
    for (var x = 0; x < WIDTH; x++) {
      if (terrain[y][x] === "." && entity[y][x] == null)
        empty.push({ x: x, y: y });
    }
  }
  if (empty.length === 0) return null;
  return empty[randInt(0, empty.length - 1)];
}

// ===== Спавн игрока (ставим маркер сущности на слое entity) =====
function spawnPlayer() {
  var pos = findRandomEmptyCell();
  if (!pos) return;
  player.x = pos.x;
  player.y = pos.y;
  entity[pos.y][pos.x] = "P";
}

function placeEntity(type) {
  // 'SW' | 'HP'
  var pos = findRandomEmptyCell(); // ищем по terrain='.' и entity==null
  if (!pos) return false;
  entity[pos.y][pos.x] = type; // занимаем клетку маркером сущности
  return true;
}

function spawnItems() {
  // мечи
  for (var i = 0; i < 2; i++) placeEntity("SW");
  // зелья
  for (var j = 0; j < 10; j++) placeEntity("HP");
}

function spawnEnemies(count) {
  for (var i = 0; i < count; i++) {
    var pos = findRandomEmptyCell(); // ищем по terrain='.' и entity==null
    if (!pos) break;
    entity[pos.y][pos.x] = "E"; // помечаем клетку сущностью
    enemies.push({
      id: i + 1,
      x: pos.x,
      y: pos.y,
      hp: ENEMY_HP,
      maxHp: ENEMY_HP,
      dmg: ENEMY_DMG,
    });
  }
}

// ===== Рендер =====
function renderField() {
  var field = document.querySelector(".field");
  field.style.width = WIDTH * TILE + "px";
  field.style.height = HEIGHT * TILE + "px";
  field.innerHTML = "";

  // 1) База: стены/пол
  for (var y = 0; y < HEIGHT; y++) {
    for (var x = 0; x < WIDTH; x++) {
      var base = document.createElement("div");
      base.className = CLASS_TERRAIN[terrain[y][x]];
      base.style.left = x * TILE + "px";
      base.style.top = y * TILE + "px";
      base.style.width = base.style.height = TILE + "px";
      field.appendChild(base);
    }
  }

  // 2) Сущности поверх
  for (var y2 = 0; y2 < HEIGHT; y2++) {
    for (var x2 = 0; x2 < WIDTH; x2++) {
      var mark = entity[y2][x2];
      if (!mark) continue;
      var e = document.createElement("div");
      e.className = CLASS_ENTITY[mark];
      e.style.left = x2 * TILE + "px";
      e.style.top = y2 * TILE + "px";
      e.style.width = e.style.height = TILE + "px";

      if (mark === "P") {
        var hp = document.createElement("div");
        hp.className = "health";
        hp.style.width =
          Math.max(
            0,
            Math.min(100, Math.round((player.hp * 100) / player.maxHp))
          ) + "%";
        e.appendChild(hp);
      }

      if (mark === "E") {
        var en = getEnemyAt(x2, y2);
        if (en) {
          var hpE = document.createElement("div");
          hpE.className = "health";
          hpE.style.width = Math.round((en.hp * 100) / en.maxHp) + "%";
          e.appendChild(hpE);
        }
      }

      field.appendChild(e);
    }
  }
}

function getEnemyAt(x, y) {
  for (var i = 0; i < enemies.length; i++) {
    if (enemies[i].x === x && enemies[i].y === y) return enemies[i];
  }
  return null;
}

function inBounds(x, y) {
  return x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT;
}

function canStep(x, y) {
  if (!inBounds(x, y)) return false; // не выходить за карту
  if (terrain[y][x] !== ".") return false; // по стенам нельзя
  var mark = entity[y][x];
  if (mark && mark !== "HP" && mark !== "SW") return false; // занято не-предметом
  return true;
}
function movePlayer(dx, dy) {
  var nx = player.x + dx;
  var ny = player.y + dy;

  if (!canStep(nx, ny)) return;

  var mark = entity[ny][nx];
  if (mark === "HP") player.hp = Math.min(player.maxHp, player.hp + 30);
  if (mark === "SW") player.dmg += 10;

  entity[player.y][player.x] = null;
  player.x = nx;
  player.y = ny;
  entity[ny][nx] = "P";
  enemiesAttack();
  enemiesMove();

  renderField();
}

function adjacent4(x, y) {
  return [
    { x: x, y: y - 1 }, // вверх
    { x: x + 1, y: y }, // вправо
    { x: x, y: y + 1 }, // вниз
    { x: x - 1, y: y }, // влево
  ].filter(function (p) {
    return p.x >= 0 && p.x < WIDTH && p.y >= 0 && p.y < HEIGHT;
  });
}

function playerAttack() {
  var cells = adjacent4(player.x, player.y);
  var hit = false;

  for (var i = 0; i < cells.length; i++) {
    var cx = cells[i].x,
      cy = cells[i].y;

    if (entity[cy][cx] === "E") {
      var en = getEnemyAt(cx, cy);
      if (!en) continue;

      en.hp -= player.dmg;
      hit = true;

      // враг умер → убрать с карты и из массива
      if (en.hp <= 0) {
        entity[cy][cx] = null;
        // удалить из массива enemies
        for (var j = 0; j < enemies.length; j++) {
          if (enemies[j] === en) {
            enemies.splice(j, 1);
            break;
          }
        }
      }
    }
  }

  if (hit) renderField(); // перерисовать, если кого-то задели
  enemiesAttack();
  enemiesMove();
}

function enemiesAttack() {
  var cells = adjacent4(player.x, player.y);

  for (var i = 0; i < cells.length; i++) {
    var cx = cells[i].x,
      cy = cells[i].y;

    if (entity[cy][cx] === "E") {
      var en = getEnemyAt(cx, cy);
      if (!en) continue;

      player.hp -= en.dmg;
      if (player.hp <= 0) {
        player.hp = 0;
        alert("Вы погибли!"); // можно заменить красивым экраном
        break;
      }
    }
  }

  renderField();
}

function enemiesMove() {
  for (var i = 0; i < enemies.length; i++) {
    var en = enemies[i];

    // случайное направление
    var d = DIRS[randInt(0, DIRS.length - 1)];
    var nx = en.x + d.dx;
    var ny = en.y + d.dy;

    // проверка границ и проходимости
    if (nx < 0 || nx >= WIDTH || ny < 0 || ny >= HEIGHT) continue;
    if (terrain[ny][nx] !== ".") continue;
    if (entity[ny][nx] != null) continue; // занято

    // обновляем карту
    entity[en.y][en.x] = null; // освободили старое место
    en.x = nx;
    en.y = ny; // новые координаты
    entity[ny][nx] = "E"; // ставим врага на новую клетку
  }

  // после движения враги атакуют, если рядом
  enemiesAttack();
}

// ===== Инициализация =====
generateRandomRooms();
generateCorridors();
spawnPlayer();
spawnItems();
spawnEnemies(10);

document.addEventListener("DOMContentLoaded", function () {
  renderField();
});

document.addEventListener("keydown", function (e) {
  var k = e.key || e.code;

  // движение (как было)
  if (k === "w" || k === "W" || k === "ArrowUp") return movePlayer(0, -1);
  if (k === "s" || k === "S" || k === "ArrowDown") return movePlayer(0, 1);
  if (k === "a" || k === "A" || k === "ArrowLeft") return movePlayer(-1, 0);
  if (k === "d" || k === "D" || k === "ArrowRight") return movePlayer(1, 0);

  // атака пробелом
  if (k === " " || k === "Space") {
    e.preventDefault(); // чтобы страница не скроллилась
    playerAttack();
  }
});
