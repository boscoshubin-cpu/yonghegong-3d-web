'use strict';
// 九华山的五个取景点共用角色和交互坐标，院落、天际线和建筑单独生成。
window.YHG3D.buildJiuhua = function buildJiuhua(world) {
  const api = window.YHG3D, T = THREE;
  const {scene,camera,camState,player,makeTex,HALL_Y:H}=api;
  const pi=Math.PI, tau=2*pi;
  let seed=1967;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.86,envMapIntensity:.13,...options});
  const stone=mat(0x94918a), dark=mat(0x292322), tile=mat(0x172126), edge=mat(0x303537);
  const timber=mat(0x5b2119), red=mat(0x99351f), cream=mat(0xdbcdb0), ink=mat(0x151b1c);
  const gold=mat(0xd19a46,{metalness:.48,roughness:.48,envMapIntensity:.64,emissive:0x4c2b0c});
  const jade=mat(0x31534e), glow=mat(0xc53b16,{emissive:0xe2380b,emissiveIntensity:.46});
  function grain(c,w,h,count){
    for(let i=0;i<count;i++){
      c.fillStyle=rand()<.5?'rgba(18,12,9,.09)':'rgba(255,253,237,.10)';
      c.fillRect(rand()*w,rand()*h,rand()*3,rand()*2);
    }
  }
  function plaster(color){
    return mat(0xffffff,{map:makeTex(512,512,(c,w,h)=>{
      c.fillStyle=color;c.fillRect(0,0,w,h);
      const grad=c.createLinearGradient(0,0,0,h);
      grad.addColorStop(0,'#10080288');grad.addColorStop(.28,'#130d0512');grad.addColorStop(.78,'#efc58009');grad.addColorStop(1,'#24231666');
      c.fillStyle=grad;c.fillRect(0,0,w,h);
      for(let i=0;i<200;i++){c.fillStyle='#19090408';c.fillRect(rand()*w,0,rand()*12,rand()*h*.75)}
      grain(c,w,h,37000);
    })});
  }
  const cinnabar=plaster('#a23a2e'), lime=plaster('#e1dccc'), ochre=plaster('#daa24e');
  const flagstones=makeTex(1024,1024,(c,w,h)=>{
    c.fillStyle='#393d38';c.fillRect(0,0,w,h);
    for(let row=0;row<10;row++)for(let i=-1;i<5;i++){
      const x=i*204.8+(row%2)*102.4,y=row*102.4;
      c.fillStyle='hsl('+(34+rand()*30)+',5%,'+(41+rand()*14)+'%)';c.fillRect(x+1,y+1,202,100);
      c.fillStyle='#ffffff37';c.fillRect(x+1,y+1,201,2);
      for(let n=0;n<40;n++){c.fillStyle='#181e1710';c.fillRect(x+rand()*184,y+rand()*98,rand()*18,rand()*3)}
    }
    grain(c,w,h,165000);
  },7,7);
  const yard=mat(0xffffff,{map:flagstones,bumpMap:flagstones,bumpScale:.052});
  const lattice=mat(0xffffff,{map:makeTex(256,512,(c,w,h)=>{
    c.fillStyle='#4d221a';c.fillRect(0,0,w,h);
    for(let i=0;i<8;i++)for(let j=0;j<14;j++){
      c.fillStyle=rand()>.4?'#211b18':'#2a211b';c.fillRect(5+i*31,6+j*26,25,20);
      c.strokeStyle='#985734';c.strokeRect(4+i*31,5+j*26,26,21);
    }
    c.lineWidth=5;c.strokeStyle='#351411';c.strokeRect(10,383,236,118);
    c.strokeStyle='#945132';c.strokeRect(20,391,216,99);grain(c,w,h,8000);
  })});
  const boxGeo=new T.BoxGeometry(), pillarGeo=new T.CylinderGeometry(1,1,1,14);
  const bead=new T.SphereGeometry(1,12,9);
  let root, batches;
  function begin(parent,name){
    root=new T.Group();root.name=name;parent.add(root);batches=new Map();return root;
  }
  function mesh(geo,m,x,y,z){
    const obj=new T.Mesh(geo,m);obj.position.set(x,y,z);obj.castShadow=obj.receiveShadow=true;root.add(obj);return obj;
  }
  // 静态构件按几何体、材质合批，切换院落时整组显隐。
  const dummy=new T.Object3D();
  function item(geo,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const key=geo.uuid+m.uuid;
    if(!batches.has(key))batches.set(key,{geo,m,ms:[]});
    dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix();
    batches.get(key).ms.push(dummy.matrix.clone());
  }
  function finish(){
    for(const {geo,m,ms} of batches.values()){
      const batch=new T.InstancedMesh(geo,m,ms.length);
      ms.forEach((a,i)=>batch.setMatrixAt(i,a));batch.castShadow=batch.receiveShadow=true;
      root.add(batch);
    }
    batches.clear();
  }
  const box=(m,...args)=>item(boxGeo,m,...args);
  const col=(m,x,y,z,r,h)=>item(pillarGeo,m,x,y,z,r,h,r);
  const ball=(m,...args)=>item(bead,m,...args);
  function beam(m,x,y,z,X,Y,Z,r){
    const v=new T.Vector3(X-x,Y-y,Z-z);
    const a=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()));
    box(m,(X+x)/2,(Y+y)/2,(Z+z)/2,r,v.length()+.025,r,a.x,a.y,a.z);
  }
  function sign(text,x,y,z,w,h){
    const map=makeTex(1024,256,(c,W,H)=>{
      c.fillStyle='#1e201d';c.fillRect(0,0,W,H);c.strokeStyle='#a57635';c.lineWidth=10;c.strokeRect(9,9,W-18,H-18);
      c.lineWidth=2;c.strokeRect(23,23,W-46,H-46);c.textAlign='center';c.textBaseline='middle';
      c.font='bold 162px "Kaiti SC","STKaiti","Songti SC",serif';c.fillStyle='#f6d48b';
      [...text].forEach((ch,i)=>c.fillText(ch,64+(i+.5)*896/text.length,132));grain(c,W,H,10000);
    });
    box(timber,x,y,z-.08,w+.12,h+.12,.13);
    mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z+.01);
  }
  function lantern(x,y,z,s=1){
    col(dark,x,y+.59*s,z,.018,.76*s);
    ball(glow,x,y,z,.39*s,.43*s,.39*s);
    for(const side of [-1,1])col(gold,x,y+side*.4*s,z,.19*s,.09*s);
    col(red,x,y-.64*s,z,.05*s,.39*s);
    for(let k=0;k<12;k++) {
      let a=k*tau/12;
      ball(red,x+.362*s*Math.cos(a),y,z+.362*s*Math.sin(a),.017*s,.22*s,.017*s);
    }
  }
  // 四坡曲面和瓦垄共用同一条举折曲线，檐角沿对角线抬起。
  const tilePattern=makeTex(384,384,(c,w,h)=>{
    for(let i=0;i<6;i++){
      const g=c.createLinearGradient(i*64,0,i*64+64,0);
      ['#12191e','#53616a','#1c2730','#122027','#2b3841'].forEach((v,j)=>g.addColorStop([0,.08,.19,.31,1][j],v));
      c.fillStyle=g;c.fillRect(i*64,0,64,h);
      for(let k=0;k<10;k++){
        c.fillStyle='#01050977';c.fillRect(i*64,k*38.4,64,4);
        c.fillStyle='#baccd850';c.fillRect(i*64,k*38.4+4,64,2);
      }
    }
    grain(c,w,h,22000);
  },1,1);
  const iron=mat(0xa3b1bc,{side:T.DoubleSide,map:tilePattern,bumpMap:tilePattern,bumpScale:.035});
  function roof(x,y,z,w,d,h,lift=.84,ridge=.49){
    const rx=w*ridge/2;
    const pos=[],idx=[],uv=[];
    for(let side=0;side<4;side++){
      const odd=side%2, dir=side<2?1:-1;
      const N=Math.ceil((odd?d:w)/.235), M=9;
      const start=pos.length/3;
      function at(u,v){
        const a=w/2*(1-v)+rx*v,b=d/2*(1-v);
        const Y=h*(.48*v+.52*v*v)+lift*Math.pow(Math.abs(u),5)*(1-v)**2;
        return [x+dir*(odd?a:u*a),y+Y,z+dir*(odd?-u*b:b)];
      }
      for(let i=0;i<=N;i++){
        const u=2*i/N-1;
        for(let j=0;j<=M;j++){
          let p=at(u,j/M);pos.push(...p);uv.push(i/6,j/4);
          if(i<N&&j<M){const k=start+i*(M+1)+j;idx.push(k,k+M+1,k+1,k+1,k+M+1,k+M+2)}
          if(i===0&&j<M)beam(edge,...p,...at(u,(j+1)/M),.19);
        }
        const a=at(u,0);
        if(i<N) {
          const b=at(2*(i+1)/N-1,0);
          for(const [m,dy,r] of [[edge,0,.13],[dark,-.15,.19],[timber,-.3,.12]]){
            beam(m,a[0],a[1]+dy,a[2],b[0],b[1]+dy,b[2],r);
          }
        }
        if(i%2===0||!odd) {
          for(let k=0;k<5;k++) {
            const p=at(u,k/5),q=at(u,(k+1)/5);
            beam(tile,p[0],p[1]+.04,p[2],q[0],q[1]+.04,q[2],.085);
          }
          ball(edge,...a,.072,.072,.072);
        }
      }
      let p=at(-1,0);
      beam(edge,...p,p[0]+(p[0]-x)*.048,p[1]+lift*.63,p[2]+(p[2]-z)*.05,.15);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
    mesh(geo,iron,0,0,0);
    box(edge,x,y+h+.14,z,2*rx+.54,.35,.33);
    for(const s of [-1,1]){
      beam(tile,x+s*rx,y+h,z,x+s*(rx+.4),y+h+.62*lift,z,.45);
      ball(edge,x+s*(rx+.4),y+h+.59*lift,z,.23,.26,.19);
    }
  }
  const rockGeo=new T.DodecahedronGeometry(1,1);
  const granite=makeTex(512,512,(c,w,h)=>{
    c.fillStyle='#9b9b92';c.fillRect(0,0,w,h);
    for(let i=0;i<900;i++){
      c.fillStyle=i%2?'#1b201b13':'#efe9dc0c';
      c.fillRect(rand()*w,rand()*h,rand()*12,rand()*116);
    }
    grain(c,w,h,58000);
  },3,2);
  const cliff=[0x666960,0x83837b,0x474f41].map(color=>mat(color,{map:granite,bumpMap:granite,bumpScale:.32}));
  const leaves=[mat(0x263f30),mat(0x334e37),mat(0x475b39),mat(0x536945)];
  const bark=mat(0x493d30);
  // 用分枝和针叶簇形成松树剪影。
  const needles=makeTex(512,256,(c,w,h)=>{
    for(let i=0;i<128;i++){
      const a=rand()*tau,r=Math.sqrt(rand());
      const x=256+195*Math.cos(a)*r,y=137+Math.sin(a)*77*r;
      c.lineWidth=2;
      c.strokeStyle='rgba(225,232,197,.95)';
      c.beginPath();c.moveTo(256+(x-256)*.63,y+21);c.lineTo(x,y);c.stroke();
      for(let j=0;j<22;j++){
        const t=rand()*pi,L=8+rand()*34;
        c.beginPath();c.moveTo(x+rand()*12,y);c.lineTo(x+Math.cos(t)*L,y-Math.sin(t)*L*.85);c.stroke();
      }
    }
  });
  const needlesMat=leaves.map(m=>new T.MeshBasicMaterial({color:m.color,map:needles,side:T.DoubleSide,alphaTest:.42}));
  const card=new T.PlaneGeometry();
  function pine(x,y,z,s){
    const dx=(rand()-.5)*s*.9;
    beam(bark,x,y,z,x+dx,y+5*s,z,.32*s);
    beam(bark,x+dx,y+5*s,z,x+.6*dx,y+8*s,z,.19*s);
    for(let i=0;i<16;i++){
      const t=i/16,a=i*2.39+rand(),L=s*(2.55-1.65*t)*(.7+.6*rand());
      const X=x+dx+L*Math.cos(a),Z=z+L*Math.sin(a),Y=y+(3.4+t*4.9)*s;
      beam(bark,x+dx*(t<.3?.85:1.1-.5*t),Y-s*.65,z,X,Y,Z,.1*s);
      const m=needlesMat[Math.floor(rand()*4)];
      for(let j=0;j<4;j++)item(card,m,X,Y+s*.28,Z,s*(2.2+rand()),s*(1.2+rand()*.5),1,(j%2)*-.67,j*pi/4,(rand()-.5)*.4);
    }
  }
  function mountains(){
    for(let layer=0;layer<3;layer++){
      const R=42+layer*25, n=320;
      const geo=new T.PlaneGeometry(1,1,n,14),pos=geo.attributes.position;
      for(let i=0;i<=n;i++){
        const a=i*tau/n;
        const g=Math.sin(7*a+layer*5)+.67*Math.cos(11*a-layer)+.29*Math.sin(27*a+layer*7)+.16*Math.sin(46*a);
        const peak=(.37+layer*.073+.11*g)*R+rand()*1.4;
        for(let j=0;j<=14;j++){
          const r=R-j*1.18+rand()*1.8+2*Math.cos(a*13+j*.13);
          pos.setXYZ(i+j*(n+1),r*Math.sin(a),peak-j*(peak+10)/14+rand()*1.4,-r*Math.cos(a));
        }
      }
      geo.computeVertexNormals();
      mesh(geo,mat([0x23382f,0x263e45,0x425f67][layer],{side:T.DoubleSide,flatShading:false}),0,0,0).castShadow=false;
    }
    for(let i=0;i<185;i++){
      const a=i*tau/185, d=33+rand()*10;
      const r=2+rand()*2;
      item(rockGeo,leaves[i%4],d*Math.sin(a),1+rand()*4,d*Math.cos(a),r,3+rand()*4,r,rand(),a);
    }
  }
  function rail(x,z,X,Z,y=0,Y=y){
    const n=Math.ceil(Math.hypot(X-x,Z-z)/1.75);
    for(let i=0;i<=n;i++){
      const t=i/n,u=x+(X-x)*t,v=z+(Z-z)*t,b=y+(Y-y)*t;
      box(stone,u,b+.51,v,.23,1.14,.23);
      box(cream,u,b+1.09,v,.27,.075,.27);
      ball(stone,u,b+1.19,v,.13,.15,.13);
    }
    for(const a of [.24,.74,.93])beam(stone,x,y+a,z,X,Y+a,Z,.115);
  }
  function grounds(){
    begin(world,'神光岭 · 山林');
    mountains();
    // 红绸与树干仍由姻缘玩法控制，九华山另用针叶枝簇。
    for(let i=0;i<42;i++){
      const a=i*2.4, u=i/42, r=(1-u*.75)*(1+rand()*1.4);
      const x=-8.4+r*Math.cos(a),z=8.4+r*Math.sin(a),y=4.3+u*2.6;
      beam(bark,-8.4,3.5+u*2.6,8.4,x,y,z,.077);
      for(let j=0;j<4;j++)item(card,needlesMat[i%4],x,y,z,2.35,1.28,1,j*.41,j*.82,a*.03);
    }
    beam(bark,-8.4,3.5,8.4,-8.4,6.65,8.4,.22);
    const ground=mesh(new T.PlaneGeometry(49,55),yard,0,.022,-2);
    ground.rotation.x=-pi/2;ground.castShadow=false;
    api.mountainGround=[ground];
    for(let i=0;i<12;i++){
      const y=(i+1)*H/12,z=-4.35-.3*i;
      box(stone,0,y/2,z,8.4,y,.305);
      box(cream,0,y-.035,z+.14,8.42,.06,.07);
      for(let k=-2;k<=2;k++)box(edge,k*1.46+(i%2)*.7,y+.002,z,.012,.005,.29);
    }
    const floor=mesh(new T.BoxGeometry(48,H,21),yard,0,H/2,-18.3);
    api.mountainGround.push(floor);
    for(let side of [-1,1]){
      rail(side*4.2,-4.2,side*4.2,-7.8,0,H);
      rail(side*4.2,-7.86,side*14,-7.86,H);
      box(stone,side*9.65,H/2,-6,10.8,H,3.6);
      box(cream,side*9.65,H,-6,10.9,.12,3.6);
      for(let j=0;j<8;j++)pine(side*(13.9+rand()*7),0,4-j*4,1.1+rand()*.95);
      for(let j=0;j<6;j++)pine(side*(13+rand()*6),0,11+j*2.7,.8+rand()*.5);
      for(let j=0;j<26;j++)item(rockGeo,cliff[j%3],side*(12+rand()*6),.35,rand()*30-8,1+rand(),.55+rand(),1.5,rand(),rand());
    }
    for(let i=0;i<18;i++)pine(-26+rand()*52,H,-32-rand()*4,.95+rand()*.65);
    finish();
  }
  function block(x,z,w,d,base,h,paint,count){
    box(paint,x,base+h/2,z,w,h,d);
    const face=z+d/2;
    for(let k=0;k<count;k++){
      let y=base+(k+.54)*h/count;
      for(let j=0;j<Math.floor(w/2);j++){
        let u=x+(j-(Math.floor(w/2)-1)/2)*2;
        box(lattice,u,y,face+.018,1.08,1.69,.08);
        box(tile,u,y+.93,face+.1,1.35,.13,.36);
        box(stone,u,y-.91,face+.08,1.27,.11,.25);
      }
      box(stone,x,y-h/count*.49,face+.02,w,.12,.21);
    }
    roof(x,base+h,z,w+1.4,d+1.5,1.9,.44,.69);
  }
  let towerInterior,towerRoof;
  function shrine(wall,w,depth,eaves,stonePosts=false){
    const z=-10.8,back=z-depth;
    box(wall,0,H+eaves/2,back,w,eaves,.42);
    for(const side of [-1,1]){
      box(wall,side*w/2,H+eaves/2,z-depth/2,.42,eaves,depth);
      box(wall,side*(w+4.4)/4,H+eaves/2,z,(w-4.4)/2,eaves,.52);
      box(stone,side*(w+4.4)/4,H+.31,z+.3,(w-4.4)/2,.62,.29);
      for(let j=0;j<3;j++){
        const x=side*(w*.295+(j-1)*1.06);
        box(lattice,x,H+2.78,z+.29,1.02,3.38,.14);
        box(timber,x+.5,H+2.78,z+.4,.085,3.47,.11);
      }
      box(timber,side*w*.295,H+4.55,z+.47,3.54,.16,.45);
      box(timber,side*w*.295,H+1.05,z+.47,3.54,.16,.36);
      box(red,side*2.22,H+2.21,z-1,.28,4.42,2.4);
      for(let i=0;i<7;i++)for(let j=0;j<3;j++)ball(gold,side*2.07,H+.5+.56*i,z-.3-j*.65,.065,.065,.065);
    }
    box(timber,0,H+eaves-.6,z,w,1.28,.75);
    const exterior=root;
    if(stonePosts){finish();towerInterior=begin(exterior,'内殿天井')}
    const ceiling=stonePosts?12.6:eaves;
    box(dark,0,H+ceiling-.05,z-depth/2,w+.6,.25,depth+.5);
    if(stonePosts) {
      box(timber,0,H+9,z-depth,w,7,.52);
      for(const side of [-1,1]){
        for(let i=0;i<3;i++){
          const x=side*(2.9+i*1.25);
          box(red,x,H+6.5,-25.35,1.08,9,.11);
          for(const d of [-.48,.48])box(gold,x+d,H+6.5,-25.26,.038,9,.05);
        }
        lantern(side*3.41,H+6.5,-20.75,1.18);
      }
      for(const side of [-1,1])box(timber,side*w/2,H+9,z-depth/2,.46,7,depth);
      for(let k=-6;k<=6;k+=2)box(gold,k,H+12.4,z-depth/2,.06,.13,depth);
    }
    if(stonePosts){
      for(let j=1;j<depth;j+=2){
        box(timber,0,H+12.21,z-j,w,.4,.34);
        box(gold,0,H+12,z-j,w,.04,.23);
      }
      finish();root=exterior;towerInterior.visible=false;
    }
    function column(x,Z){
      col(stonePosts?stone:timber,x,H+eaves/2,Z,.205,eaves);
      col(stone,x,H+.21,Z,.34,.42);
      col(cream,x,H+.47,Z,.27,.12);
      for(let i=0;i<3;i++){
        box(i===1?jade:timber,x,H+eaves-.95+.245*i,Z,.57+.42*i,.22,.78+.23*i);
        box(gold,x,H+eaves-.85+.245*i,Z,.55+.42*i,.04,.79+.23*i);
      }
    }
    for(const side of [-1,1]){
      for(let j=0;j<7;j++)column(side*(w/2+.9),z+1.5-j*(depth+3)/6);
      for(let j=0;j<3;j++)if(!stonePosts||j!==1)column(side*2.65,z+1.5-j*(depth+3)/2);
      lantern(side*3.48,H+eaves-1.45,z+1.7,1.02);
      lantern(side*(w/2-.24),H+eaves-1.45,z+1.7,.86);
    }
    for(let j=0;j<4;j++)box([timber,jade,red,gold][j],0,H+eaves-.5+j*.14,z+1.5,w+2.6,j===3?.045:.14,.54);
    for(let j=-18;j<=18;j++)box(timber,j*(w+2)/36,H+eaves-.17,z+2.1,.11,.16,1.2,.1);
  }
  function pagoda(){
    const z=-20.8;
    for(let i=0;i<3;i++)item(oct,cream,0,H+.24+i*.45,z,2.95-.21*i,.45,2.95-.21*i,0,pi/8);
    for(let i=0;i<7;i++){
      const r=2.18-i*.167, y=H+1.35+i*1.28;
      item(oct,red,0,y+.52,z,r,1.05,r,0,pi/8);
      for(let j=0;j<8;j++){
        const a=j*pi/4, D=r*.925;
        const x=D*Math.sin(a),Z=z+D*Math.cos(a);
        box(timber,x,y+.52,Z,r*.67,.87,.1,0,a);
        box(ink,x*1.04,y+.52,z+(Z-z)*1.04,r*.51,.76,.06,0,a);
        const X=(D+.13)*Math.sin(a),V=z+(D+.13)*Math.cos(a);
        ball(gold,X,y+.24,V,.244,.072,.15,0,a);
        ball(gold,X,y+.32,V,.2,.087,.12,0,a);
        ball(gold,X,y+.46,V,.126,.17,.096,0,a);
        ball(gold,X,y+.672,V,.083,.093,.083);
        ball(gold,X,y+.772,V,.043,.044,.043);
        for(const k of [-1,1])ball(gold,X+k*.118*Math.cos(a),y+.452,V-k*.118*Math.sin(a),.052,.139,.071,0,a,k*.25);
        const u=a+pi/8;
        col(gold,r*Math.sin(u),y+.52,z+r*Math.cos(u),.049,1.04);
      }
      item(oct,gold,0,y+1.05,z,r+.38,.095,r+.38,0,pi/8);
      item(tier,timber,0,y+1.2,z,r+.42,.26,r+.42,0,pi/8);
    }
    col(gold,0,H+10.93,z,.13,1.3);ball(gold,0,H+11.62,z,.22,.3,.22);
  }
  const oct=new T.CylinderGeometry(1,1,1,8),tier=new T.CylinderGeometry(.67,1,1,8);
  function hall(id){
    const site=begin(world,id);
    const tower=id==='roushen', cliffside=id==='tiantai', palace=id==='baisui', pond=id==='huacheng';
    const w=tower?14:cliffside?13:16, height=tower?6.1:5.8;
    const paint=tower?cinnabar:palace||pond?lime:ochre;
    shrine(paint,w,15,height,tower);
    if(tower){
      finish();towerRoof=begin(site,'重檐');
      for(const side of [-1,1]){
        box(cinnabar,side*6.32,H+8.28,-18.3,.24,3.62,13.5);
      }
      box(cinnabar,0,H+8.28,-25,12.8,3.62,.23);
      roof(0,H+6.1,-18.3,20,21,2.8,1.06,.28);
      box(cinnabar,0,H+8.28,-11.6,12.8,3.62,.23);
      for(let i=-6;i<=6;i++)box(timber,i,H+9,-11.44,.15,2.25,.22);
      for(let i=-5;i<=5;i++)box(lattice,i+.0,H+9,-11.43,.75,1.55,.06);
      box(timber,0,H+9.94,-11.34,13.5,.41,.4);
      roof(0,H+10.22,-18.3,16.8,17.6,3.95,1.22,.46);
      sign('東南第一山',0,H+5.13,-8.92,4.62,1.17);
      sign('肉身寶殿',0,H+8.95,-11.17,3.5,1.04);
      finish();root=site;pagoda();
      for(const side of [-1,1])for(let j=0;j<4;j++){
        const u=side*4.35,v=-14-j*2.55;
        col(timber,u,H+5.9,v,.22,11.8);
        col(gold,u,H+1,v,.25,.1);
        lantern(u,H+5.55,v,1.04);
      }
      for(const side of [-1,1]){
        block(14.8*side,-17,7,10,H,4.45,cinnabar,1);
        box(cinnabar,side*12.8,H+1.55,-9,7,3.1,.48);
        box(tile,side*12.8,H+3.18,-9,7.5,.22,1.05);
      }
    } else if(palace||cliffside) {
      block(0,-18.25,w,14.8,H+height,cliffside?6.5:9,paint,cliffside?2:3);
      for(const side of [-1,1]){
        const floors=palace?(side===1?5:4):3;
        block(side*(w/2+4),side===1?-14:-18,8,12,H,floors*3.07,paint,floors);
        for(let i=0;i<13;i++){
          const k=rand()*6;
          item(rockGeo,cliff[i%3],side*((cliffside?10.4:14)+rand()*5),H+rand()*3,-8+rand()*7,1.7+k*.38,(cliffside?6:4)+k,2+rand()*2,.16,i,-side*.18);
        }
      }
      if(cliffside){
        for(const side of [-1,1]){
          // 脚下的登山道随山壁逐渐收窄，在殿前留出回转空间。
          rail(side*4.8,11,side*5.8,3);
          rail(side*5.8,3,side*4.35,-4.2);
          for(let j=0;j<9;j++){
            const z=10-j*1.76, x=side*(7.6+Math.sin(j*.5));
            item(rockGeo,cliff[j%3],x,.1,z,1.66,1.3+rand()*2,1.72,.21,j,.21);
            if(j%3===0)pine(x,1,z,.54+rand()*.38);
          }
        }
        for(let i=0;i<24;i++){
          const a=pi*(i+.5)/24;
          box(stone,2.43*Math.cos(a),H+2.85+2.43*Math.sin(a),-9.15,.4,.57,.85,0,0,a-pi/2);
        }
        for(const side of [-1,1])box(stone,side*2.43,H+1.44,-9.15,.56,2.9,.84);
        sign('中天世界',0,H+5.88,-8.68,3.9,.96);
      }else{
        sign('百歲宮',0,H+5.1,-8.84,3.6,1.23);
        for(let i=0;i<11;i++){
          const x=9.6+i*.59;
          item(rockGeo,cliff[i%3],x,.48,-5+Math.sin(i),2.17,3.4+i*.54,2.5,.19,i,.23);
        }
        pine(8.95,1.65,-4.7,.89);
        for(const side of [-1,1]){
          box(lime,side*7.76,H+10.26,-10.66,.39,9.42,.56);
          for(let i=0;i<3;i++)box(tile,side*7.76,H+8.9+i*3,-10.58,.56,.11,.79);
        }
      }
    } else {
      roof(0,H+5.8,-18,w+4,19,3.85,pond?.68:1.12,.6);
      sign(pond?'化城寺':'祇園禪寺',0,H+4.95,-8.82,4,1.23);
      for(const s of [-1,1]){
        block(s*14,-13,7,14,H,pond?6.2:7.2,paint,2);
        if(pond){
          if(s<0)continue;
          const water=mat(0x436761,{metalness:.31,roughness:.19,envMapIntensity:.64});
          const pool=mesh(new T.CircleGeometry(1,64),water,s*6.6,.06,14.8);
          for(let j=0;j<38;j++){
            const a=rand()*tau,r=Math.sqrt(rand())*.87;
            const X=6.6+5.8*r*Math.sin(a),Z=14.8+4.4*r*Math.cos(a);
            col(leaves[j%4],X,.08,Z,.12+rand()*.2,.025);
            if(j%6===0)for(let k=0;k<8;k++)ball(cream,X+.09*Math.sin(k*pi/4),.19,Z+.09*Math.cos(k*pi/4),.068,.112,.061);
          }
          pool.rotation.x=-pi/2;pool.scale.set(5.8,4.4,1);
          for(let i=0;i<48;i++){
            let a=tau*i/48;
            box(stone,s*6.6+5.8*Math.sin(a),.17,14.8+4.4*Math.cos(a),.8,.34,.35,0,a);
          }
        }else{
          block(s*15,1.4,8,12,0,5.3,ochre,1);
          for(let i=0;i<3;i++){
            const x=s*(7.25+i*1.24),y=H+9.6-i*1.28;
            box(ochre,x,y/2,-9.2,1.34,y,.54);
            box(tile,x,y,-9.2,1.51,.21,.93);
            box(cream,x,y-.25,-9.2,1.43,.16,.72);
            box(tile,x+s*.55,y+.21,-9.2,.25,.44,.81);
          }
        }
      }
    }
    if(!tower){
      box(timber,0,H+.53,-21,10,1.06,3.5);
      box(gold,0,H+1.1,-21,10.2,.12,3.62);
      for(const side of [-1,1]) {
        box(red,side*4,H+.59,-19.21,.85,.75,.18);
        for(let i=0;i<6;i++)lantern(side*5.1,H+4.2,-12.5-i*2,.86);
      }
      const figures=palace?['teacher']:cliffside?['budai']:pond?['enshrined-buddha']:['enshrined-buddha','past','discourse'];
      figures.forEach((asset,i)=>{
        const original=asset==='enshrined-buddha';
        new T.GLTFLoader().load(original?'./assets/enshrined-buddha.glb':'./assets/statues/'+asset+'.glb',({scene:figure})=>{
          if(original)figure.getObjectByName('pCube1')?.removeFromParent();
          if(asset==='budai'||asset==='discourse')figure.rotateY(-pi/2);
          const bounds=new T.Box3().setFromObject(figure,true),center=bounds.getCenter(new T.Vector3());
          const s=(i?2.67:3.78)/(bounds.max.y-bounds.min.y);
          const mount=new T.Group();mount.scale.setScalar(s);
          mount.position.set((i===1?-3.1:i===2?3.1:0)-center.x*s,H+1.16-bounds.min.y*s,-21-center.z*s);
          mount.add(figure);site.add(mount);
        });
      });
    }
    finish();
    return site;
  }

  const sites=new Map();
  let active,ready=false,previousFog;
  function haze(){
    const night=api.journal.mood==='night',dusk=api.journal.mood==='dusk';
    scene.fog=new T.Fog(night?0x17233b:dusk?0xb78166:0x9bb4bf,26,active==='tiantai'?120:146);
  }
  api.onMoodChange.push(()=>{if(world.visible){previousFog=scene.fog;haze()}});
  function visit(cfg){
    if(!ready){grounds();ready=true}
    if(!sites.has(cfg.id))sites.set(cfg.id,hall(cfg.id));
    active=cfg.id;
    sites.forEach((group,id)=>{group.visible=id===active});
    haze();
  }
  function projection(fov){
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  }
  function enable(on){
    if(on){previousFog=scene.fog}
    else{
      if(previousFog)scene.fog=previousFog;
      projection(matchMedia('(max-width:700px) and (orientation:portrait)').matches?54:51);
    }
  }
  function arrive(){
    const angle=({baisui:-.27,zhiyuan:.29,huacheng:.21})[active]||0;
    Object.assign(player,{x:Math.sin(angle)*7,z:active==='huacheng'?11.35:12.6,y:.08,pose:'idle',target:null,poseUntil:0,rotY:pi});
    Object.assign(camState,{inHallView:false,dist:16.5,yaw:angle,pitch:.22});
    camState.target.set(player.x,2.68,player.z-4.2);
    api.updateDockActive();
    document.getElementById('view-txt').textContent='进大殿';
  }
  api.mountainCamera=(smooth,portrait)=>{
    const t=camState.target;
    const inside=T.MathUtils.smoothstep(-t.z,7,14);
    const f=portrait?Math.max(64,Math.min(78,2*Math.atan(.319/camera.aspect)*180/pi)):55;
    projection(f+inside*((active==='roushen'?74:60)-f));
    const r=smooth.dist*(1-inside*.28);
    const pitch=smooth.pitch-.10*(1-inside);
    const x=t.x+Math.sin(smooth.yaw)*r*Math.cos(pitch);
    const y=t.y+Math.sin(pitch)*r;
    const z=t.z+Math.cos(smooth.yaw)*r*Math.cos(pitch);
    const inTower=active==='roushen'&&inside>.95;
    if(towerInterior){towerInterior.visible=inTower;towerRoof.visible=!inTower}
    if(inside>.95){
      // 穿过门槛后切入室内，近处廊柱留在镜头背后。
      const yaw=smooth.yaw-(camState.inHallView?.22:0);
      const isTower=active==='roushen';
      const radius=isTower?8.85:7.65;
      camera.position.set(Math.sin(yaw)*radius, H+1.75+(smooth.pitch-.2)*4.7, -20.8+Math.cos(yaw)*radius);
      camera.lookAt(0,H+(isTower?4.14:2.9),-20.8);
      projection(isTower?(portrait?88:80):56);
      return;
    }
    camera.position.set(x,y,z);
    const lookY=portrait?3.95:4.95;
    camera.lookAt(t.x,lookY+(H+(active==='roushen'?3.45:2.32)-lookY)*inside,t.z-6);
  };
  return {visit,enable,arrive};
};
