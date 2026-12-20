export async function registerCache(){
 if(!import.meta.env.PROD||!('serviceWorker' in navigator))return;
 try{
  await Promise.race([
   (async()=>{await navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{scope:import.meta.env.BASE_URL});await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller)await new Promise<void>(resolve=>{
     const done=()=>{navigator.serviceWorker.removeEventListener('controllerchange',done);resolve();};
     navigator.serviceWorker.addEventListener('controllerchange',done,{once:true});
     if(navigator.serviceWorker.controller)done();else setTimeout(done,1500);
    });
   })(),new Promise<void>(resolve=>setTimeout(resolve,2000))
  ]);
 }catch(e){console.warn('Asset cache unavailable',e);}
}
