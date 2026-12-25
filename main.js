const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: 1000,
    height: 600,
    pixelArt: true,
    backgroundColor: '#bce6ed',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'matter', matter: { debug: false } },
    scene: [Loading, Game, UI, GameOver, Victory]
};

const game = new Phaser.Game(config);

