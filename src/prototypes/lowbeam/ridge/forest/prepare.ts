// The pavement may ask for the finished survey synchronously, even without
// a loading screen. Both paths advance the same generator and share its data.
export function survey<T extends object>(build:()=>Generator<void,T>){
  let job:Generator<void,T>|undefined,result:T|undefined;
  function next(){
    const item=(job??=build()).next();
    if(item.done){result=item.value;job=undefined;}
  }
  function get(){
    while(!result)next();
    return result;
  }
  async function prepare(){
    const scheduler=(globalThis as {scheduler?:{yield?:()=>Promise<void>}}).scheduler;
    let t=performance.now();
    while(!result){
      next();
      if(performance.now()-t>5){
        if(scheduler?.yield)await scheduler.yield();
        else await new Promise<void>(resolve=>setTimeout(resolve,0));
        t=performance.now();
      }
    }
  }
  return {get,prepare,reset(){result=undefined;job=undefined;}};
}

