// Local environmental sounds. All generated noise and bird calls stay in the browser.
var AmbientAudioController = new Phaser.Class({
    initialize: function AmbientAudioController(scene) {
        this.scene = scene;
        this.context = scene.sound.context || null;
        this.nodes = [];
        this.nextBird = 0;
        this.birdVoices = new Set();
        this.flyGain = null;
        this.flyTarget = 0;
        this.rainGain = this.windGain = null;
        if (this.context && this.context.createBuffer) {
            try { this.createWeather(); this.createFlyBuzz(); } catch { this.disposeWeather(); }
        }
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy());
    },
    createWeather: function () {
        const ctx = this.context;
        const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        const output = this.scene.sound.masterVolumeNode || ctx.destination;
        const makeNoise = (type, frequency, volume) => {
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.loop = true;
            const filter = ctx.createBiquadFilter();
            filter.type = type;
            filter.frequency.value = frequency;
            const gain = ctx.createGain();
            gain.gain.value = 0;
            source.connect(filter);
            filter.connect(gain);
            gain.connect(output);
            source.start();
            this.nodes.push(source, filter, gain);
            return { gain, filter, volume };
        };
        this.rain = makeNoise('highpass', 1700, .13);
        this.rainGain = this.rain.gain;
        this.wind = makeNoise('lowpass', 600, .65);
        this.windGain = this.wind.gain;
        const gust = ctx.createOscillator();
        const depth = ctx.createGain();
        gust.frequency.value = .23;
        depth.gain.value = 100;
        gust.connect(depth);
        depth.connect(this.wind.filter.frequency);
        gust.start();
        this.nodes.push(gust, depth);
    },
    createFlyBuzz: function () {
        const ctx = this.context;
        const output = this.scene.sound.masterVolumeNode || ctx.destination;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 480;
        filter.Q.value = 1.1;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        filter.connect(gain);
        if (pan) { gain.connect(pan); pan.connect(output); } else gain.connect(output);
        const carrier = ctx.createOscillator();
        carrier.type = 'sawtooth';
        carrier.frequency.value = 145;
        const wing = ctx.createOscillator();
        wing.frequency.value = 28;
        const wobble = ctx.createGain();
        wobble.gain.value = 8;
        wing.connect(wobble);
        wobble.connect(carrier.frequency);
        carrier.connect(filter);
        carrier.start(); wing.start();
        this.flyGain = gain;
        this.flyPan = pan;
        this.nodes.push(carrier, wing, wobble, filter, gain);
        if (pan) this.nodes.push(pan);
    },
    proximity: function (x, y, sourceX, sourceY, radius) {
        const distance = Math.hypot(x - sourceX, (y - sourceY) * .55);
        return Math.max(0, 1 - distance / radius);
    },
    stormProximity: function (x) {
        return Math.min(1, Math.max(...[900, 2450, 4100, 5650].map(
            center => Math.max(0, 1 - Math.abs(x - center) / 1400)
        )) * 1.8);
    },
    update: function (time, progress) {
        const player = this.scene.player;
        if (!player) return;
        const weather = Math.max(0, 1 - progress) * this.stormProximity(player.x);
        const ctx = this.context;
        if (ctx && this.rainGain && this.windGain) {
            const now = ctx.currentTime;
            const rain = this.scene.secondStageUnlocked ? 0 : .10 * weather * weather * SoundSettings.values.rain;
            this.rainGain.gain.setTargetAtTime(rain, now, this.scene.secondStageUnlocked ? .06 : .3);
            // The broad breeze follows the local storm. The tornado has its own spatial sound.
            const gust = .72 + .28 * Math.sin(time * .0017);
            const tornado = Math.abs(this.scene.tornadoController?.windAt(player.x, player.y) || 0) / 6.2;
            this.windGain.gain.setTargetAtTime(.65 * Math.max(weather * gust, tornado) * SoundSettings.values.wind, now, .3);
        }
        if (this.flyGain && this.scene.fly?.active) {
            const fly = this.scene.fly;
            const strength = this.proximity(player.x, player.y, fly.x, fly.y, 520);
            this.flyTarget = .32 * Math.pow(strength, 1.2) * SoundSettings.values.fly;
            this.flyGain.gain.setTargetAtTime(this.flyTarget, ctx.currentTime, .07);
            if (this.flyPan) this.flyPan.pan.setTargetAtTime(
                Phaser.Math.Clamp((fly.x - player.x) / 520, -1, 1), ctx.currentTime, .08);
        }
        if (!ctx || !this.rainGain || !this.scene.passedTunnel || progress < .55 || time < this.nextBird) return;
        let closest = null, strength = 0;
        for (const tree of this.scene.regrowth) {
            if (tree.texture.key !== 'eco-tree' || tree.alpha < .4) continue;
            const nearby = this.proximity(player.x, player.y, tree.x, tree.y, 600) * tree.alpha;
            if (nearby > strength) { strength = nearby; closest = tree; }
        }
        if (!closest || strength < .08) return;
        this.nextBird = time + 1700 + Math.random() * 2400;
        this.chirp(strength, Phaser.Math.Clamp((closest.x - player.x) / 600, -1, 1));
    },
    chirp: function (strength, pan) {
        const ctx = this.context;
        const output = this.scene.sound.masterVolumeNode || ctx.destination;
        const now = ctx.currentTime;
        for (let i = 0; i < 3; i++) {
            const start = now + i * .17;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
            osc.type = 'sine';
            const pitch = 1850 + Math.random() * 450 + i * 120;
            osc.frequency.setValueAtTime(pitch, start);
            osc.frequency.exponentialRampToValueAtTime(pitch * 1.4, start + .055);
            osc.frequency.exponentialRampToValueAtTime(pitch * .88, start + .12);
            gain.gain.setValueAtTime(0, start);
            gain.gain.linearRampToValueAtTime(Math.max(.0001, .075 * strength * SoundSettings.values.birds), start + .025);
            gain.gain.exponentialRampToValueAtTime(.0001, start + .13);
            osc.connect(gain);
            if (panner) { panner.pan.value = pan; gain.connect(panner); panner.connect(output); }
            else gain.connect(output);
            const voice = { osc, gain, panner };
            this.birdVoices.add(voice);
            osc.onended = () => {
                osc.disconnect(); gain.disconnect(); panner?.disconnect();
                this.birdVoices.delete(voice);
            };
            osc.start(start);
            osc.stop(start + .14);
        }
    },
    disposeWeather: function () {
        for (const node of this.nodes) {
            try { node.stop?.(); } catch {}
            try { node.disconnect(); } catch {}
        }
        this.nodes = [];
        this.rainGain = this.windGain = null;
    },
    suspend: function () {
        if (this.rainGain && this.windGain) {
            const now = this.context.currentTime;
            for (const node of [this.rainGain, this.windGain, this.flyGain]) {
                if (!node) continue;
                node.gain.cancelScheduledValues(now);
                node.gain.setValueAtTime(0, now);
            }
        }
        this.flyTarget = 0;
        for (const voice of this.birdVoices) {
            try { voice.osc.stop(); } catch {}
        }
    },
    destroy: function () {
        this.disposeWeather();
        for (const voice of this.birdVoices) {
            try { voice.osc.stop(); } catch {}
        }
        this.birdVoices.clear();
    }
});
