javascript:(function(){
/* ================= TinySandbox by legendofjosiah ================== */

// Create main sandbox window
const win = document.createElement('div');
win.style.position='absolute';
win.style.top='50px';
win.style.left='50px';
win.style.width='800px';
win.style.height='500px';
win.style.border='3px solid #555';
win.style.borderRadius='8px';
win.style.background='rgba(0,0,0,0.8)';
win.style.zIndex='999999';
win.style.display='flex';
win.style.flexDirection='column';
win.style.resize='both';
win.style.overflow='hidden';
win.style.userSelect='none';
document.body.appendChild(win);

// Title bar for dragging
const titleBar = document.createElement('div');
titleBar.style.height='30px';
titleBar.style.background='#333';
titleBar.style.cursor='move';
titleBar.style.color='#fff';
titleBar.style.display='flex';
titleBar.style.alignItems='center';
titleBar.style.justifyContent='center';
titleBar.innerText='TinySandbox';
win.appendChild(titleBar);

// Canvas
const canvas = document.createElement('canvas');
canvas.width = win.clientWidth;
canvas.height = win.clientHeight-30;
canvas.style.background='rgba(0,0,0,0.1)';
win.appendChild(canvas);
const ctx = canvas.getContext('2d');

// Make window draggable
let dragOffset = {x:0,y:0}; 
let draggingWindow=false;
titleBar.addEventListener('mousedown', e=>{
    draggingWindow=true;
    dragOffset.x = e.clientX - win.offsetLeft;
    dragOffset.y = e.clientY - win.offsetTop;
});
document.addEventListener('mousemove', e=>{
    if(draggingWindow){
        win.style.left=(e.clientX-dragOffset.x)+'px';
        win.style.top=(e.clientY-dragOffset.y)+'px';
    }
});
document.addEventListener('mouseup', e=>{ draggingWindow=false; });

// Resize canvas with window
const resizeObserver = new ResizeObserver(()=>{
    canvas.width = win.clientWidth;
    canvas.height = win.clientHeight-30;
});
resizeObserver.observe(win);

// Globals
let npcs=[], objects=[], keys={}, mouse={x:0,y:0,down:false,dragging:null};
let camera={x:0,y:0,firstPerson:null};
let gravity=0.5;

// Weapons
const weapons=['🗡️','🔫','💣'];
let currentWeapon=0;

// Input
canvas.addEventListener('mousedown', e=>{
    mouse.down=true; mouse.dragging=null;
    [...npcs,...objects].forEach(o=>{
        const dx = e.offsetX - o.x;
        const dy = e.offsetY - o.y;
        if(Math.abs(dx)<o.w/2 && Math.abs(dy)<o.h/2) mouse.dragging=o;
    });
});
canvas.addEventListener('mouseup', e=>{ mouse.down=false; mouse.dragging=null; });
canvas.addEventListener('mousemove', e=>{ mouse.x=e.offsetX; mouse.y=e.offsetY; });
document.addEventListener('keydown', e=>{ keys[e.key.toLowerCase()]=true; });
document.addEventListener('keyup', e=>{ keys[e.key.toLowerCase()]=false; });

// NPC Class
class NPC{
    constructor(x,y){
        this.x=x; this.y=y; this.w=30; this.h=50;
        this.vx=0; this.vy=0; this.legSwing=0;
        this.health=100; this.controlled=false; this.color='green';
    }
    update(){
        if(!this.controlled) this.vx+=(Math.random()-0.5)*0.5;
        else{
            if(keys['w']||keys['arrowup']) this.vy-=0.5;
            if(keys['s']||keys['arrowdown']) this.vy+=0.5;
            if(keys['a']||keys['arrowleft']) this.vx-=0.5;
            if(keys['d']||keys['arrowright']) this.vx+=0.5;
        }
        this.vy+=gravity;
        this.x+=this.vx; this.y+=this.vy;
        // Floor
        if(this.y+this.h/2>canvas.height){this.y=canvas.height-this.h/2; this.vy=0;}
        if(this.x-this.w/2<0){this.x=this.w/2; this.vx=0;}
        if(this.x+this.w/2>canvas.width){this.x=canvas.width-this.w/2; this.vx=0;}
        this.vx*=0.9; this.vy*=0.9; this.legSwing+=0.2;
    }
    draw(ctx){
        const {x,y,w,h,legSwing,color}=this;
        // Head
        ctx.fillStyle='peachpuff'; ctx.beginPath();
        ctx.arc(x,y-h/2,h/6,0,2*Math.PI); ctx.fill();
        // Torso
        ctx.fillStyle=color; ctx.fillRect(x-w/4,y-h/2+h/6,w/2,h/2);
        // Arms
        ctx.fillStyle='light'+color;
        ctx.fillRect(x-w/2,y-h/4,w/4,h/10);
        ctx.fillRect(x+w/4,y-h/4,w/4,h/10);
        // Legs
        ctx.fillStyle='dark'+color;
        ctx.fillRect(x-w/6,y+h/4+Math.sin(legSwing)*5,w/8,h/4);
        ctx.fillRect(x+w/12,y+h/4-Math.sin(legSwing)*5,w/8,h/4);
    }
}

// Object Class
class SandboxObject{
    constructor(x,y,emoji='⬛'){ this.x=x; this.y=y; this.w=30; this.h=30; this.vx=0; this.vy=0; this.emoji=emoji; }
    update(){
        this.vy+=gravity; this.x+=this.vx; this.y+=this.vy;
        if(this.y+this.h/2>canvas.height){this.y=canvas.height-this.h/2; this.vy=0;}
        if(this.x-this.w/2<0){this.x=this.w/2; this.vx=0;}
        if(this.x+this.w/2>canvas.width){this.x=canvas.width-this.w/2; this.vx=0;}
        this.vx*=0.9; this.vy*=0.9;
    }
    draw(ctx){ ctx.font=this.h+'px Arial'; ctx.fillText(this.emoji,this.x-this.w/2,this.y+this.h/2-5); }
}

// Spawn panel
const panel=document.createElement('div');
panel.style.position='absolute'; panel.style.top='35px'; panel.style.left='5px';
panel.style.width='150px'; panel.style.background='rgba(50,50,50,0.9)';
panel.style.border='2px solid #666'; panel.style.borderRadius='6px';
panel.style.padding='5px'; panel.style.color='#fff';
panel.style.fontSize='12px'; panel.style.cursor='default';
win.appendChild(panel);

// Draggable panel
let panelDrag=false, panelOffset={x:0,y:0};
panel.addEventListener('mousedown', e=>{ panelDrag=true; panelOffset.x=e.offsetX; panelOffset.y=e.offsetY; });
document.addEventListener('mousemove', e=>{ if(panelDrag){ panel.style.left=(e.clientX-panelOffset.x)+'px'; panel.style.top=(e.clientY-panelOffset.y)+'px'; } });
document.addEventListener('mouseup', e=>{ panelDrag=false; });

// Populate panel
const addPanelButton = (text,action)=>{
    const btn=document.createElement('button');
    btn.innerText=text; btn.style.width='100%'; btn.style.margin='2px 0'; btn.style.cursor='pointer';
    btn.onclick=()=>{ action(); };
    panel.appendChild(btn);
};

// Add buttons for NPCs, weapons, objects
addPanelButton('Spawn NPC', ()=>{ npcs.push(new NPC(canvas.width/2,canvas.height/2)); });
weapons.forEach((w,i)=>{ addPanelButton('Spawn '+w, ()=>{ objects.push(new SandboxObject(canvas.width/2,canvas.height/2,w)); }); });
addPanelButton('Spawn Box', ()=>{ objects.push(new SandboxObject(canvas.width/2,canvas.height/2,'⬛')); });

// Spawn some initial NPCs
for(let i=0;i<3;i++){ npcs.push(new NPC(100+i*60,100)); }

// Main loop
function loop(){
    ctx.clearRect(0,0,canvas.width,canvas.height);

    objects.forEach(o=>{
        if(mouse.dragging===o && mouse.down){ o.x=mouse.x; o.y=mouse.y; o.vx=0; o.vy=0; }
        else o.update(); o.draw(ctx);
    });

    npcs.forEach(n=>{
        if(mouse.dragging===n && mouse.down && !n.controlled){ n.x=mouse.x; n.y=mouse.y; n.vx=0; n.vy=0; }
        else n.update(); n.draw(ctx);
    });

    requestAnimationFrame(loop);
}
loop();

// Possess NPC with right-click
canvas.addEventListener('contextmenu', e=>{
    e.preventDefault();
    npcs.forEach(n=>{
        const dx=e.offsetX-n.x, dy=e.offsetY-n.y;
        if(Math.abs(dx)<n.w/2 && Math.abs(dy)<n.h/2){ n.controlled=true; camera.firstPerson=n; }
    });
});

// Exit first-person
document.addEventListener('keydown', e=>{
    if(e.key.toLowerCase()==='f'){
        if(camera.firstPerson){ camera.firstPerson.controlled=false; camera.firstPerson=null; }
    }
});

// Weapon switch
document.addEventListener('keydown', e=>{ if(['1','2','3'].includes(e.key)) currentWeapon=parseInt(e.key)-1; });

console.log('TinySandbox Loaded! Drag window, resize edges, use spawn panel, right-click NPC to possess, WASD to move, F to exit, 1-3 to switch weapons.');
})();
