// Prueba de integración de la página servida, con un lienzo nativo sin ventana.
const { JSDOM } = require("jsdom");
const { createCanvas } = require("@napi-rs/canvas");
const assert = require("node:assert/strict");
async function run() {
  const canvas = createCanvas(600, 500);
  const page = await JSDOM.fromURL("http://127.0.0.1:8000/", {
    resources: "usable",
    runScripts: "dangerously",
    beforeParse(w) {
      // jsdom no implementa la presentación modal nativa.
      w.HTMLDialogElement.prototype.showModal ??= function () {
        this.open = true;
      };
      w.HTMLDialogElement.prototype.close ??= function () {
        this.open = false;
      };
      w.fetch = (url) => fetch(new URL(url, w.location.href));
      w.ResizeObserver = class {
        constructor(f) {
          this.f = f;
        }
        observe() {
          this.f();
        }
      };
      w.HTMLCanvasElement.prototype.getContext = () => canvas.getContext("2d");
      w.HTMLCanvasElement.prototype.getBoundingClientRect = () => ({
        width: 600,
        height: 500,
      });
    },
  });
  const { document: d, Event } = page.window;
  const $ = (s) => d.querySelector(s);
  const esperar = async (f) => {
    for (let i = 0; i < 150; i++) {
      if (f()) return;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw Error($("#detail").textContent);
  };
  await esperar(() => $(".result"));
  const comprobarAyuda = (total, texto) => {
    const detalle = $("#detail").textContent;
    $("#axesOpen").click();
    assert.ok($("#axesDialog").open);
    assert.equal(d.querySelectorAll("#axesBody dt").length, 3);
    assert.ok($("#axesBody").textContent.includes(total));
    assert.match($("#axesBody dd:last-child").textContent, texto);
    $("#axesClose").click();
    assert.ok(!$("#axesDialog").open);
    assert.equal($("#detail").textContent, detalle);
  };
  comprobarAyuda("74,48 %", /tempo/);
  assert.ok(canvas.toBuffer("image/png").length > 30000);
  const buscar = (kind, q) => {
    $('[data-kind="' + kind + '"]').click();
    $("#search").value = q;
    $("#search").dispatchEvent(new Event("input"));
    $(".result").click();
    console.log($("#detail").textContent.slice(0, 380));
  };
  buscar("track", "Blinding Lights");
  assert.match($("#detail").textContent, /Blinding Lights/i);
  $("#detail [data-album]").click();
  assert.match($("#detail").textContent, /DISTRIBUCIÓN/);
  $("#legend button").click();
  assert.match($("#detail").textContent, /PERFIL MEDIO/);
  buscar("album", "Random Access Memories");
  assert.match($("#detail").textContent, /insuficiente/);
  buscar("artist", "Arctic Monkeys");
  assert.match($("#detail").textContent, /ARTISTA SELECCIONADO/);
  buscar("genre", "reggaeton");
  assert.match($("#detail").textContent, /GÉNERO SELECCIONADO/);
  buscar("album", "Favourite Worst Nightmare");
  assert.match($("#detail").textContent, /11pistas.*1\.15.*2\.23/);
  buscar("album", "Aquamosh");
  assert.match($("#detail").textContent, /1.78.*2.20.*4.4 %/);
  const cambiar = async (id) => {
    $("#config").value = id;
    $("#config").dispatchEvent(new Event("change"));
    await esperar(() => !$("#config").disabled);
    console.log(
      $("#message").textContent,
      $("#detail").textContent.slice(0, 370),
    );
  };
  await cambiar("km95");
  comprobarAyuda("61,82 %", /voz hablada/);
  assert.match($("#detail").textContent, /Aquamosh.*2.14.*2.63.*6.4 %/);
  await cambiar("gm65");
  assert.match($("#methodBody").textContent, /Mezcla gaussiana/);
  await cambiar("km65f");
  comprobarAyuda("74,77 %", /tempo/);
  assert.equal($("#totalTracks").textContent.replace(/\D/g, ""), "88731");
  for (const id of ["color", "shape", "size"]) {
    $("#" + id).selectedIndex = 1;
    $("#" + id).dispatchEvent(new Event("change"));
  }
  assert.match($("#key").textContent, /Energía.*mayor.*popular/);
  $("#resetStyle").click();
  assert.equal($("#color").value, "cluster");
  page.window.close();
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
