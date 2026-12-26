// Environmental effects are overlays on the original Tiled map.
var EcoVisuals = (() => {
    function create(scene) {
        if (!scene.textures.exists('eco-shrink-potion')) {
            const texture = scene.textures.createCanvas('eco-shrink-potion', 36, 52);
            const c = texture.getContext();
            c.fillStyle = '#283c49'; c.fillRect(10, 4, 16, 7); c.fillRect(12, 10, 12, 10);
            c.fillStyle = '#aa7549'; c.fillRect(12, 1, 12, 7);
            c.fillStyle = '#a4d5ce'; c.fillRect(14, 10, 8, 12);
            c.fillStyle = '#283c49'; c.fillRect(6, 20, 24, 28); c.fillRect(10, 47, 16, 4);
            c.fillStyle = '#a4d5ce'; c.fillRect(9, 21, 18, 24);
            c.fillStyle = '#8a62cd'; c.fillRect(9, 28, 18, 16);
            c.fillStyle = '#c9a8ff'; c.fillRect(11, 29, 4, 12); c.fillRect(17, 26, 6, 3);
            c.fillStyle = '#f2e7ff'; c.fillRect(12, 21, 3, 5);
            texture.refresh();
        }
        if (!scene.textures.exists('eco-story-space')) {
            const texture=scene.textures.createCanvas('eco-story-space',500,210);
            const c=texture.getContext();
            const sky=c.createLinearGradient(0,0,500,210);
            sky.addColorStop(0,'#101d36');sky.addColorStop(.55,'#263354');sky.addColorStop(1,'#172a43');
            c.fillStyle=sky;c.fillRect(0,0,500,210);
            let seed=381;
            const r=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
            for(let i=0;i<320;i++) {
                c.fillStyle=i%4?'#a6c4d2':'#f6dfad';
                c.fillRect(Math.floor(r()*500),Math.floor(r()*210),i%13===0?2:1,1);
            }
            const cx=394,cy=180,rad=120;
            c.fillStyle='#578aa2';
            c.beginPath();c.arc(cx,cy,rad+3,0,Math.PI*2);c.fill();
            for(let y=58;y<210;y+=2) for(let x=272;x<500;x+=2) {
                const dx=(x-cx)/rad,dy=(y-cy)/rad,d=dx*dx+dy*dy;
                if(d>1) continue;
                const land=Math.sin(x*.058+y*.025)+Math.cos(y*.085-x*.018)+.6*Math.sin(x*.11-y*.052);
                const shade=Math.sqrt(1-d);
                c.fillStyle=land>.35
                    ? (shade>.55?'#609b72':'#467968')
                    : (shade>.55?'#397fa2':'#315c85');
                c.fillRect(x,y,2,2);
            }
            texture.refresh();
        }
        if (!scene.textures.exists('eco-spring')) {
            const texture=scene.textures.createCanvas('eco-spring',134,64);
            const c=texture.getContext();
            c.fillStyle='#283c49';c.fillRect(10,52,114,12);c.fillRect(3,0,128,14);
            c.fillStyle='#68818c';c.fillRect(15,54,104,6);
            c.fillStyle='#324e5d';
            for(let i=0;i<5;i++) {
                const y=13+i*8, left=i%2 ? 31 : 94;
                for(let j=0;j<9;j++) c.fillRect(left+(i%2 ? j : -j)*6,y+Math.floor(j/3)*2,9,5);
            }
            c.fillStyle='#96aeb3';c.fillRect(8,2,118,7);
            c.fillStyle='#d5e0dc';c.fillRect(12,2,109,3);
            c.fillStyle='#d8a54e';
            for(let x=14;x<120;x+=22) c.fillRect(x,8,11,4);
            texture.refresh();
        }
        if (!scene.textures.exists('eco-ship')) {
            const texture = scene.textures.createCanvas('eco-ship', 280, 150);
            const c = texture.getContext();
            function oval(x,y,rx,ry,fill) {
                c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
                c.fillStyle=fill; c.fill(); c.strokeStyle='#24434a'; c.lineWidth=4; c.stroke();
            }
            oval(140,101,124,28,'#31585f');
            oval(140,91,126,24,'#72b6a8');
            oval(140,67,60,39,'#9ed9c9');
            oval(140,73,42,23,'#65b6ad');
            for(let x=48;x<=232;x+=23) oval(x,99,5,4,'#f3cc75');
            oval(140,126,37,7,'#e6bd68');
            texture.refresh();
        }
        for (let variant=0;variant<4;variant++) {
            const key='eco-flora-'+variant;
            if(scene.textures.exists(key)) continue;
            const texture=scene.textures.createCanvas(key, 40, 32);
            const c=texture.getContext();
            const r=(()=>{let n=53+variant*19;return()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296;};})();
            for(let i=0;i<8;i++) {
                const x=5+Math.floor(r()*30), y=8+Math.floor(r()*17);
                c.fillStyle=i%2?'#669948':'#92b65b';
                c.fillRect(x,y,3,29-y); c.fillRect(x-2,y,4,3);
            }
            if(variant%2) {
                c.fillStyle='#608646';c.fillRect(20,8,2,23);
                c.fillStyle='#eab963';c.fillRect(16,6,9,5);c.fillRect(19,3,3,11);
                c.fillStyle='#ad7742';c.fillRect(19,7,3,3);
            }
            texture.refresh();
        }
        if (!scene.textures.exists('eco-tree')) {
            const texture=scene.textures.createCanvas('eco-tree',64,96);
            const c=texture.getContext();
            c.fillStyle='#59483a';c.fillRect(27,44,11,52);
            c.fillStyle='#896344';c.fillRect(29,48,4,43);
            const leaves=[[17,30,30,27],[26,15,24,32],[38,27,21,30],[8,42,25,20],[25,39,31,23]];
            for(const [x,y,w,h] of leaves) {
                c.fillStyle='#346b48';
                c.fillRect(x+4,y,w-8,h);c.fillRect(x,y+5,w,h-10);
                c.fillStyle='#468557';
                c.fillRect(x+4,y-3,w-8,h-3);c.fillRect(x+2,y+3,w-4,h-10);
                c.fillStyle='#65a05b';c.fillRect(x+6,y-3,w-13,5);
            }
            c.fillStyle='#83b565';
            for(const [x,y] of [[22,29],[31,18],[42,30],[13,44],[31,42]]) c.fillRect(x,y,5,3);
            texture.refresh();
        }
    }
    function mapPreview(scene, offset=0, vertical=-310) {
        const map=scene.make.tilemap({key:'map'});
        const tiles=map.addTilesetImage('spritesheet','tiles',126,126);
        const desert=map.addTilesetImage('desert','backgroundDesert',126,126);
        const grass=map.addTilesetImage('grass','backgroundGrass',126,126);
        const layers=[map.createLayer('Background',[desert,grass],0,0)];
        for(const name of ['Ground','Plataforms','Box']) layers.push(map.createLayer(name,tiles,0,0));
        layers.forEach((layer,i)=>layer.setScale(.75).setPosition(-offset*.75,vertical).setDepth(-30+i));
        return layers;
    }
    function atmosphere(scene) {
        const tint=scene.add.graphics().setScrollFactor(0).setDepth(-8);
        const sky=scene.add.graphics().setScrollFactor(0).setDepth(-7);
        const rain=scene.add.graphics().setScrollFactor(0).setDepth(9);
        const dust=scene.add.graphics().setScrollFactor(0).setDepth(8);
        let seed=719;
        const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
        const drops=Array.from({length:110},()=>[random()*1500-250,random()*900-150,.65+random()*.7]);
        return (time,progress,secondStageUnlocked=false)=>{
            const strength=Math.max(0,1-progress);
            tint.clear(); sky.clear(); rain.clear(); dust.clear();
            tint.fillStyle(0x465b6c,.27*strength).fillRect(-500,-350,2000,1300);
            const sunlight=Math.max(0,Math.min(1,(progress-.55)/.45));
            if(sunlight>0) {
                sky.lineStyle(3,0xffe6a3,.25*sunlight);
                for(let i=0;i<12;i++) {
                    const angle=i*Math.PI/6+time*.00003;
                    sky.lineBetween(840+Math.cos(angle)*38,150+Math.sin(angle)*38,
                        840+Math.cos(angle)*51,150+Math.sin(angle)*51);
                }
                sky.fillStyle(0xffdf83,.18*sunlight).fillCircle(840,150,55);
                sky.fillStyle(0xffe6a3,.9*sunlight).fillCircle(840,150,31);
            }
            if(strength>.03) {
                for(let i=0;i<5;i++) {
                    const x=((i*270+time*.018)%1550)-250, y=55+(i%3)*26;
                    sky.fillStyle(0x394b59,.7*strength);
                    sky.fillEllipse(x,y,190,34);
                    sky.fillEllipse(x-37,y-12,80,40);
                    sky.fillEllipse(x+20,y-16,95,48);
                }
            }
            if(strength<.03) return;
            const gust=.75+.25*Math.sin(time*.0017);
            const slant=(8+gust*11)*strength;
            dust.fillStyle(0xd0b58a,.23*strength);
            for(let i=0;i<24;i++) {
                const x=((time*(.12+(i%4)*.035)+i*117)%1120)-60;
                const y=470+(i*29)%120+Math.sin(time*.002+i)*5;
                dust.fillEllipse(x,y,5+(i%4)*4,2+(i%2));
            }
            rain.lineStyle(2,0xd1e8e5,.38*strength);
            for(let i=0;i<Math.floor(drops.length*(secondStageUnlocked ? 0 : strength));i++) {
                const [x,y,s]=drops[i];
                const px=((x-time*.19*s+100000)%1500)-250;
                const py=((y+time*.65*s+100000)%900)-150;
                rain.lineBetween(px,py,px-slant*s,py+20*s*strength);
            }
            rain.lineStyle(2,0xe6eee4,.25*strength);
            for(let i=0;i<8;i++) {
                const x=((time*(.2+i*.015)+i*183)%1500)-250, y=125+i*57;
                rain.lineBetween(x,y,x+40*strength,y-5);
            }
        };
    }
    return {create,mapPreview,atmosphere};
})();

