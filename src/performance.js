// Evaluate real display intervals, not physics ticks. Pauses and tab switches
// break the sample window. The chosen quality preset and DPR cap never change.
export function qualityController(){
  let level=0,elapsed=0,frames=0,cooldown=0,stable=0,target=0;
  function clear(){elapsed=frames=stable=0;}
  return {
    get level(){return level;},
    get scale(){return 1-Math.max(0,level-1)*.1;},
    reset(){level=cooldown=0;clear();},
    sample(ms,cap){
      if(cap!==target){clear();target=cap;}
      if(ms<=0||ms>250){clear();return;}
      if(cooldown>0){cooldown-=ms;return;}
      elapsed+=ms;
      frames++;
      if(elapsed<2000)return;
      const ratio=elapsed*cap/(frames*1000);
      const previous=level;
      if(ratio>1.15&&level<3)level++;
      stable=ratio<=1.045?stable+elapsed:0;
      if(stable>=8000&&level>0)level--;
      elapsed=frames=0;
      if(previous!==level){cooldown=4000;stable=0;}
    }
  };
}

// Time all passes together. Never wait for a GPU result on the render thread.
function gpuTimer(gl){
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if(!ext)return null;
  const waiting=[];
  let current,ms;
  function clear(){
    for(const query of waiting)gl.deleteQuery(query);
    waiting.length=0;
    ms=undefined;
  }
  return {
    begin(){
      if(gl.getParameter(ext.GPU_DISJOINT_EXT))clear();
      while(waiting.length&&gl.getQueryParameter(waiting[0],gl.QUERY_RESULT_AVAILABLE)){
        const query=waiting.shift();
        ms=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;
        gl.deleteQuery(query);
      }
      if(waiting.length>=4||gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY))return;
      current=gl.createQuery();
      if(current)gl.beginQuery(ext.TIME_ELAPSED_EXT,current);
    },
    end(){
      if(current){
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        waiting.push(current);
        current=null;
      }
      return ms;
    },
    clear
  };
}

export function performancePanel(renderer,scenery,panel){
  let timer,shown=false,elapsed=0,frames=0,autoReset;
  return {
    show(flag){
      if(shown===Boolean(flag))return;
      shown=Boolean(flag);
      panel.hidden=!shown;
      if(shown){
        autoReset=renderer.info.autoReset;
        renderer.info.autoReset=false;
        timer=gpuTimer(renderer.getContext());
        elapsed=frames=0;
      }else{
        timer?.clear();
        renderer.info.autoReset=autoReset;
      }
    },
    begin(){
      if(!shown)return;
      renderer.info.reset();
      timer?.begin();
    },
    end(ms,level){
      if(!shown)return;
      const gpu=timer?.end();
      if(ms<=0||ms>1000)elapsed=frames=0;
      else {elapsed+=ms;frames++;}
      if(frames&&elapsed<500)return;
      const {render,memory}=renderer.info;
      const stats=scenery.stats();
      const timing=frames?Math.round(1000*frames/elapsed)+' fps   '+(elapsed/frames).toFixed(1)+' ms':'Paused';
      panel.textContent=[
        timing+'   GPU '+(gpu==null?'—':gpu.toFixed(1)+' ms'),
        render.calls+' calls   '+render.triangles.toLocaleString()+' triangles',
        stats.cells+' cells   '+stats.visible+' visible / '+stats.ready+' loaded batches',
        (stats.worker?'Worker '+stats.pending+' pending':'CPU fallback')+'   Stream '+stats.ms.toFixed(2)+' ms',
        memory.geometries+' geometries   '+memory.textures+' textures',
        renderer.getPixelRatio().toFixed(2)+'× DPR   '+(level?'Adaptive '+level:'Base quality')
      ].join('\n');
      if(elapsed>=500)elapsed=frames=0;
    }
  };
}
