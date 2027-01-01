import * as T from 'three';

// The same furrows run continuously from the root flare up to the crown.
// A shallow bend and alternating dark bark ridges break the cylinder silhouette.
export function cedarTrunk(){
  const positions=[],colors=[],indices=[];
  const rings=[[0,1.58],[.045,1.43],[.085,1.1],[.19,.94],[.45,.77],[.73,.48],[1,.19]];
  const segments=22;
  rings.forEach(([h,r],level)=>{
    for(let i=0;i<segments;i++){
      const angle=i/segments*Math.PI*2+h*.45;
      const ridge=i%2 ? .88 : 1.05;
      const width=r*ridge*(1+.09*Math.cos(angle*5));
      positions.push(Math.cos(angle)*width+.34*Math.sin(h*5),h-.5,Math.sin(angle)*width);
      const light=(i%2 ? .58 : 1.04)+.12*Math.cos(i*13);
      const moss=(1-T.MathUtils.smoothstep(h,.04,.22))*(.55+.38*Math.cos(i*7));
      colors.push(light*(1-.38*moss),light*(.73+.48*moss),light*(.5-.14*moss));
      if(level){
        const a=level*segments+i,b=level*segments+(i+1)%segments;
        indices.push(a-segments,a,b,b,b-segments,a-segments);
      }
    }
  });
  return coloredGeometry(positions,colors,indices);
}

function coloredGeometry(positions,colors,indices){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Model tapered buttress roots in place so that each tip disappears into
// the hillside at its own ground elevation. All roots share one draw call.
export function rootNetwork(trees,ground,path,rim){
  const positions=[],colors=[],indices=[];
  for(const {x,z,radius} of trees){
    for(let branch=0;branch<6;branch++){
      const a=branch*Math.PI/3+x*7+Math.sin(z*5+branch)*.19;
      const length=radius*(3.1+1.25*Math.sin(a*8+z));
      const dx=Math.cos(a),dz=Math.sin(a);
      const endX=x+length*dx,endZ=z+length*dz;
      if(endX<rim(endZ)+.65||Math.abs(endX-path(endZ))<2.8)continue;
      for(let i=0;i<=5;i++){
        const t=i/5, bend=Math.sin(t*Math.PI)*radius*.43;
        const cx=x+dx*t*length-dz*bend,cz=z+dz*t*length+dx*bend;
        const width=radius*(.54-.48*t);
        const h=radius*(1.65*(1-t)**2+.19*(1-t))-.045;
        const base=positions.length/3;
        for(const side of [-1,0,1]){
          const u=cx+dz*side*width,v=cz-dx*side*width;
          positions.push(u,ground(u,v)+(side?-.065:h),v);
          if(side)colors.push(.058,.033,.016);
          else colors.push(.17,.103+.07*Math.sin(a+i)**2,.041);
        }
        if(i)for(let k=base;k<base+2;k++)indices.push(k-3,k,k+1,k-3,k+1,k-2);
      }
    }
  }
  return coloredGeometry(positions,colors,indices);
}

// A raised fold catches a sliver of light along the spine of each leaf.
export function fallenLeaf(){
  return coloredGeometry(
    [0,.02,-.54, -.22,.02,-.15, 0,.08,-.13, .22,0,-.15,
      -.15,.03,.19, 0,.09,.18, .13,.025,.19, .035,.14,.5],
    [.53,.39,.25, .68,.56,.38, 1,.96,.7, .9,.73,.52,
      .72,.52,.32, 1,.97,.72, .93,.76,.49, .74,.6,.37],
    [0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,5,5,7,6],
  );
}
