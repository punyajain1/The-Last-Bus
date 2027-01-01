import {bakePixels,canopyPixels} from './terrain-data.js';
import {grassData,groveData,leafData} from './scenery-data.js';

self.onmessage=({data:{token,task}})=>{
  let result;
  switch(task.type){
    case 'surfaces':
      result={soil:bakePixels(false),stone:bakePixels(true),flagstone:bakePixels(true,true),canopy:canopyPixels()};
      break;
    case 'grass': result=grassData(task.id,task.extra); break;
    case 'grove': result=groveData(task.trees,task.index); break;
    case 'leaves': result=leafData(); break;
    default: throw new Error('Unknown scenery task');
  }
  const buffers=[];
  function collect(value){
    if(ArrayBuffer.isView(value))buffers.push(value.buffer);
    else if(value)Object.values(value).forEach(collect);
  }
  collect(result);
  self.postMessage({token,result},buffers);
};
