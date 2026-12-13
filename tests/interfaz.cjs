// Prueba de integración de la página servida, con un lienzo nativo sin ventana.
const {JSDOM}=require("jsdom");
const {createCanvas}=require("@napi-rs/canvas");
const assert=require("node:assert/strict");
async function run(){
 const canvas=createCanvas(600,500);
 const page=await JSDOM.fromURL("http://127.0.0.1:8000/",{
  resources:"usable",runScripts:"dangerously",
  beforeParse(w){
    w.fetch=url=>fetch(new URL(url,w.location.href));
    w.ResizeObserver=class{constructor(f){this.f=f}observe(){this.f()}};
    w.HTMLCanvasElement.prototype.getContext=()=>canvas.getContext("2d");
    w.HTMLCanvasElement.prototype.getBoundingClientRect=()=>({width:600,height:500});
  }});
 const {document:d,Event}=page.window;
 const $=s=>d.querySelector(s);
 const esperar=async f=>{
   for(let i=0;i<150;i++){if(f())return;await new Promise(r=>setTimeout(r,100))}
   throw Error($("#detail").textContent);
 };
 await esperar(()=>$(".result"));
 assert.ok(canvas.toBuffer("image/png").length>30000);
 const buscar=(kind,q)=>{
   $('[data-kind="'+kind+'"]').click();
   $("#search").value=q;
   $("#search").dispatchEvent(new Event("input"));
   $(".result").click();
   console.log($("#detail").textContent.slice(0,380));
 };
 buscar("track","Blinding Lights");
 assert.match($("#detail").textContent,/Blinding Lights/i);
 $("#detail [data-album]").click();
 assert.match($("#detail").textContent,/DISTRIBUCIÓN/);
 $("#legend button").click();
 assert.match($("#detail").textContent,/PERFIL MEDIO/);
 buscar("album","Random Access Memories");
 assert.match($("#detail").textContent,/insuficiente/);
 page.window.close();
}
run().catch(e=>{console.error(e);process.exitCode=1});
