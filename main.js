const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: 1000,
    height: 600,
    antialias: true,
    backgroundColor: '#bce6ed',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'matter', matter: { debug: false, gravity: { y: 1.15 } } },
    scene: [Loading, Menu, Intro, Game, UI, GameOver, Victory, SoundOptions]
};

const game = new Phaser.Game(config);

