const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');

function loadClass(file, name) {
    const Phaser = {
        Class: function (definition) {
            const Constructor = definition.initialize;
            Object.assign(Constructor.prototype, definition);
            return Constructor;
        },
        Scene: function () {},
        Input: { Keyboard: { JustDown: () => false } }
    };
    const context = vm.createContext({ Phaser });
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context);
    return context[name];
}

function existsWithExactCase(relative) {
    let dir = root;
    for (const part of relative.split('/')) {
        if (!fs.readdirSync(dir).includes(part)) return false;
        dir = path.join(dir, part);
    }
    return true;
}

test('todos os recursos carregados existem com a capitalização correta', () => {
    const loader = fs.readFileSync(path.join(root, 'scenes/LoadingGameScene.js'), 'utf8');
    const assets = [...loader.matchAll(/'(Assets\/[^']+)'/g)].map(match => match[1]);
    assert.ok(assets.length > 10);
    for (const asset of assets) assert.ok(existsWithExactCase(asset), asset);
});

test('o mapa contém os objetivos e camadas esperados', () => {
    const map = JSON.parse(fs.readFileSync(path.join(root, 'Assets/Map/mapaTeste7.json')));
    for (const name of ['Background', 'Ground', 'Plataforms', 'Box', 'Objects']) {
        assert.ok(map.layers.some(layer => layer.name === name), name);
    }
    const objects = map.layers.find(layer => layer.name === 'Objects').objects;
    assert.ok(objects.some(o => o.name === 'packaging'));
    assert.ok(objects.some(o => o.name === 'trash'));
    assert.ok(objects.some(o => o.name === 'greenFlag'));
});

test('os atlas usados pelo carregador têm frames válidos', () => {
    const expected = {
        PlayerSprite: ['4.png', '5.png', '6.png', '7.png'],
        FlySprite: ['fly_1.png', 'fly_2.png'],
        TornadoSprite: ['tornado-1.png'],
        bombSprite: ['bomb1.png', 'bomb2.png'],
        explosionSprite: ['explosion_0.png', 'explosion_9.png'],
        boxSprite: ['box_1.png', 'box_3.png'],
        yellowFlagSprite: ['flagYellow1.png', 'flagYellow2.png'],
        greenFlagSprite: ['flagGreen1.png', 'flagGreen2.png']
    };
    for (const [atlas, names] of Object.entries(expected)) {
        const data = JSON.parse(fs.readFileSync(path.join(root, 'Assets/Sprites', atlas + '.json')));
        for (const name of names) assert.ok(data.frames.some(frame => frame.filename === name), atlas + ': ' + name);
    }
});

test('colisões funcionam nas duas ordens e ignoram pares sem jogador', () => {
    const Game = loadClass('scenes/GameScene.js', 'Game');
    const game = new Game();
    let callback;
    const player = {};
    const item = {};
    const hits = [];
    game.player = player;
    game.playerController = { handleCollision: o => hits.push(o) };
    game.matter = { world: { on: (event, fn) => { callback = fn; } } };
    game.setupCollisionEvents();
    callback({ pairs: [
        { bodyA: { gameObject: player }, bodyB: { gameObject: item } },
        { bodyA: { gameObject: item }, bodyB: { parent: { gameObject: player } } },
        { bodyA: { gameObject: item }, bodyB: { gameObject: {} } }
    ] });
    assert.deepEqual(hits, [item, item]);
});

test('dano respeita a invulnerabilidade e termina o jogo sem vidas', () => {
    const Player = loadClass('controllers/PlayerController.js', 'PlayerController');
    const scene = {
        lives: 3, invulnerableUntil: 0, time: { now: 100, delayedCall() {} },
        finish(key) { this.finished = true; this.result = key; },
        anims: { exists: () => true }
    };
    scene.player = { setAlpha() {} };
    const controller = new Player(scene);
    controller.loseLife(1);
    controller.loseLife(1);
    assert.equal(scene.lives, 2);
    scene.time.now = 1700;
    controller.loseLife(2);
    assert.equal(scene.lives, 0);
    assert.equal(scene.result, 'GameOver');
});

