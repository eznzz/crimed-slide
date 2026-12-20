export async function registerCache(){
 if(!import.meta.env.PROD||!('serviceWorker' in navigator))return;
 try{await navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{scope:import.meta.env.BASE_URL});}
 catch(e){console.warn('Asset cache unavailable',e);}
}
