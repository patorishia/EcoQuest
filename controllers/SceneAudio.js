// Short, original synthesized cues for the story and victory scenes.
var SceneAudio = new Phaser.Class({
    initialize: function SceneAudio(scene) {
        this.scene = scene;
        this.ctx = scene.sound.context || null;
        this.voices = new Set();
        this.nextPhrase = 0;
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy());
    },
    tone: function (frequency, endFrequency, duration, volume, type = 'sine', delay = 0) {
        const ctx = this.ctx;
        if (!ctx || !ctx.createOscillator) return;
        const level = SoundSettings.values.cinema;
        if (!level) return;
        const start = ctx.currentTime + delay;
        const oscillator = ctx.createOscillator(), gain = ctx.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, start);
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
        gain.gain.setValueAtTime(.0001, start);
        gain.gain.linearRampToValueAtTime(Math.max(.0001, volume * level), start + Math.min(.08, duration / 3));
        gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
        oscillator.connect(gain);
        gain.connect(this.scene.sound.masterVolumeNode || ctx.destination);
        const voice = { oscillator, gain };
        this.voices.add(voice);
        oscillator.onended = () => {
            oscillator.disconnect(); gain.disconnect(); this.voices.delete(voice);
        };
        oscillator.start(start);
        oscillator.stop(start + duration + .01);
    },
    storyPage: function (page) {
        this.silence();
        if (page === 0) this.tone(105, 155, 1.6, .055, 'triangle');
        if (page === 1) {
            this.tone(290, 55, 1.6, .07, 'triangle');
            this.tone(75, 38, .45, .08, 'sine', 1.5);
        }
        if (page === 2) {
            this.tone(440, 660, .35, .045);
            this.tone(550, 825, .4, .04, 'sine', .25);
        }
        this.nextPhrase = 0;
    },
    storyMusic: function (time, page) {
        if (time < this.nextPhrase) return;
        this.nextPhrase = time + 5200;
        const notes = [[196, 246.94, 293.66, 246.94], [174.61, 220, 196, 146.83],
            [220, 261.63, 329.63, 293.66]][page];
        notes.forEach((note, i) => this.tone(note, note, 1.35, .025, 'sine', i * .72));
    },
    victoryCue: function (cue) {
        if (cue === 'badge') [392, 493.88, 587.33].forEach((n, i) => this.tone(n, n, .5, .045, 'sine', i * .12));
        if (cue === 'landing') this.tone(310, 95, 1.8, .065, 'triangle');
        if (cue === 'boarding') this.tone(440, 720, .55, .045);
        if (cue === 'launch') this.tone(110, 340, 2.2, .07, 'triangle');
    },
    silence: function () {
        for (const voice of this.voices) {
            try { voice.oscillator.stop(); } catch {}
            try { voice.gain.disconnect(); } catch {}
        }
        this.voices.clear();
    },
    destroy: function () {
        this.silence();
    }
});
