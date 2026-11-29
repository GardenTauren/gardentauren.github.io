const $ = (selector, root = document) => root.querySelector(selector);
const sim = new LabSimulation();
const windows = new Map();
let topLayer = 20;
let toastTimeout;
const terminalLines = ["OCTOSEC / LAB TERMINAL", "Simulación local. Escribí help para explorar el puesto.", ""];
const shareByName = "\\\\archivos.lab.example\\equipo";

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function btn(text, handler, className) {
  const node = el("button", text, className);
  node.type = "button";
  node.addEventListener("click", handler);
  return node;
}
function toast(message) {
  $("#toast").textContent = message;
  $("#toast").classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => $("#toast").classList.remove("show"), 4200);
}
function focusWindow(win) { win.style.zIndex = ++topLayer; }
const titles = { ticket: "Mesa de ayuda", terminal: "Terminal de diagnóstico", network: "Red del laboratorio", journal: "Bitácora del turno", automation: "Taller de automatización", design: "Mesa de game design", profile: "Alejandro Jaufmann" };
function openApp(id, trigger) {
  if (!titles[id]) return;
  if (windows.has(id)) {
    const win = windows.get(id);
    focusWindow(win);
    $(".window-bar button", win).focus();
    return;
  }
  const win = el("section", undefined, "app-window");
  win.dataset.app = id;
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-labelledby", "title-" + id);
  const bar = el("div", undefined, "window-bar");
  const title = el("h2", titles[id]); title.id = "title-" + id;
  const close = btn("×", () => {
    win.remove(); windows.delete(id);
    if (trigger?.isConnected) trigger.focus();
  });
  close.setAttribute("aria-label", "Cerrar " + titles[id]);
  bar.append(title, close);
  const body = el("div", undefined, "window-body");
  win.append(bar, body); $("#windows").append(win); windows.set(id, win);
  focusWindow(win); renderers[id](body);
  win.addEventListener("pointerdown", () => focusWindow(win));
  win.addEventListener("keydown", event => { if (event.key === "Escape") close.click(); });
  makeDraggable(win, bar);
  close.focus();
}
document.addEventListener("lab-open", event => openApp(event.detail));
function makeDraggable(win, bar) {
  let drag;
  bar.addEventListener("pointerdown", event => {
    if (event.target.closest("button") || matchMedia("(max-width:650px)").matches) return;
    const rect = win.getBoundingClientRect();
    drag = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    win.style.transform = "none"; win.style.left = rect.left + "px"; win.style.top = rect.top + "px";
    bar.setPointerCapture(event.pointerId);
  });
  bar.addEventListener("pointermove", event => {
    if (!drag) return;
    const x = Math.min(Math.max(0, event.clientX - drag.x), Math.max(0, innerWidth - win.offsetWidth));
    const y = Math.min(Math.max(0, event.clientY - drag.y), Math.max(0, innerHeight - win.offsetHeight));
    win.style.left = x + "px"; win.style.top = y + "px";
  });
  ["pointerup","pointercancel","lostpointercapture"].forEach(name => bar.addEventListener(name, () => { drag = undefined; }));
}
window.addEventListener("resize", () => {
  for (const win of windows.values()) {
    win.style.left = "50%"; win.style.top = "50%"; win.style.transform = "translate(-50%,-50%)";
  }
});
function refresh(id) {
  const body = windows.get(id)?.querySelector(".window-body");
  if (body) { body.replaceChildren(); renderers[id](body); }
}
function sync() {
  document.body.classList.toggle("resolved", sim.verified);
  $("#shift-status").textContent = sim.verified ? "ACCESO VERIFICADO" : "INCIDENTE ABIERTO";
  document.dispatchEvent(new CustomEvent("lab-state", { detail: { verified: sim.verified, dns: sim.dns } }));
  ["journal","network","ticket"].forEach(refresh);
}
function runCommand(raw) {
  if (raw.trim().toLowerCase() === "clear") terminalLines.splice(0);
  else {
    const wasVerified = sim.verified;
    const result = sim.command(raw);
    if (raw.trim()) terminalLines.push("lab> " + raw.trim(), result, "");
    if (!wasVerified && sim.verified) toast("Carpeta recuperada. Tu devolución está en el ticket.");
  }
  const output = $("#terminal-output");
  if (output) { output.textContent = terminalLines.join("\n"); output.scrollTop = output.scrollHeight; }
  sync();
}
const go = id => () => openApp(id);
const renderers = {
  ticket(body) {
    body.append(el("p", "SOPORTE REMOTO · CASO SIMULADO", "meta"), el("h3", "«La VPN conecta. La carpeta no.»"),
      el("p", "Sofía se conecta desde su casa, pero la ruta " + shareByName + " dejó de abrir. Necesita recuperar los documentos compartidos del equipo."),
      el("p", "Investigá, intervení y verificá el acceso usando la misma ruta que utiliza Sofía.", "hint"));
    const row = el("div", undefined, "row");
    row.append(btn("Ir a la terminal", go("terminal"), "accent"), btn("Ver la red", go("network")), btn("Consultar bitácora", go("journal")));
    body.append(row);
    if (sim.verified) {
      body.append(el("h4", "Mi devolución técnica"), el("p", "Yo primero probaría la carpeta por IP y después consultaría el nombre. En este caso, el DNS doméstico no conoce el registro interno. Al asignar el DNS del laboratorio al cliente VPN, el nombre resuelve. Cierro la verificación abriendo de nuevo la ruta habitual de Sofía."), el("h4", "Sobre tu recorrido"));
      sim.debrief().split("\n\n").forEach(text => body.append(el("p", text)));
      body.append(el("p", "Acceso recuperado. Podés repetir el turno y explorar otro orden de diagnóstico.", "good"));
    } else {
      body.append(el("h4", "Una pista, si la necesitás"));
      const hint = el("p", "");
      body.append(btn("Pedir pista", () => { hint.textContent = "¿El recurso falla también cuando lo abrís por IP? Compará ese resultado con una consulta al nombre."; }), hint);
    }
  },
  terminal(body) {
    body.append(el("p", "CLIENTE VPN / SOFÍA · COMANDOS SIMULADOS", "meta"));
    const output = el("pre", terminalLines.join("\n")); output.id = "terminal-output";
    output.setAttribute("aria-label", "Historial de terminal"); output.tabIndex = 0;
    body.append(output);
    const form = el("form", undefined, "terminal-entry"), input = el("input");
    input.id = "command"; input.autocomplete = "off"; input.spellcheck = false;
    input.setAttribute("aria-label", "Comando de diagnóstico");
    const send = el("button", "Ejecutar"); send.type = "submit";
    form.append(input, send);
    form.addEventListener("submit", event => { event.preventDefault(); runCommand(input.value); input.value = ""; input.focus(); });
    body.append(form);
    const chips = el("div", undefined, "chips");
    ["help","ipconfig /all","route print","ping 10.42.0.20","nslookup archivos.lab.example","Test-NetConnection 10.42.0.20 -Port 445","open \\\\10.42.0.20\\equipo","open " + shareByName].forEach(command => {
      chips.append(btn(command, () => { input.value = command; input.focus(); }));
    });
    body.append(chips);
  },
  network(body) {
    body.append(el("p", "TOPOLOGÍA DEL ESCENARIO", "meta"), el("h3", "Seguí la conexión"));
    const map = el("div", undefined, "map"), line = el("div", undefined, "map-line");
    ["Notebook","Túnel VPN","Servidor SMB"].forEach((name, index) => {
      const node = el("div", name, "node");
      node.append(el("small", ["10.42.0.50","Ruta instalada","10.42.0.20"][index]));
      if (index) line.append(el("span", "", "wire")); line.append(node);
    });
    map.append(line, el("p", sim.dns === "internal" ? "DNS INTERNO · 10.42.0.10 · nombre registrado" : "DNS DOMÉSTICO · 192.168.1.1 · nombre desconocido", "dns-status"));
    body.append(map, el("p", "La conectividad IP, la resolución de nombres y el acceso al recurso se comprueban por separado desde la terminal."));
    const label = el("label", "DNS del cliente VPN", "field"), select = el("select"); select.id = "dns";
    [["domestic","192.168.1.1 · doméstico"],["internal","10.42.0.10 · interno del laboratorio"]].forEach(([value,text]) => {
      const option = el("option", text); option.value = value; option.selected = sim.dns === value; select.append(option);
    });
    label.append(select); body.append(label);
    body.append(el("p", "El ajuste representa la configuración del cliente. En un entorno real depende de la solución VPN y de las políticas de DNS.", "meta"));
    const row = el("div", undefined, "row");
    row.append(btn("Aplicar DNS", () => { sim.setDns(select.value); sync(); toast("DNS aplicado. Verificá el recurso desde la terminal."); }, "accent"),
      btn("Verificar en terminal", go("terminal")), btn("Reiniciar servidor", () => {
        sim.restartServer(); sync(); toast("Reinicio registrado. Revisá su consecuencia en la bitácora.");
      }));
    body.append(row);
  },
  journal(body) {
    body.append(el("h3", "Lo que pasó en tu turno"), el("p", "Al recargar la página empieza un turno nuevo.", "meta"));
    const list = el("ol", undefined, "journal");
    sim.events.forEach(text => list.append(el("li", text)));
    body.append(list, btn("Descargar bitácora", () => download("turno-nocturno.txt", sim.events.join("\n\n"), "text/plain;charset=utf-8")));
  },
  automation(body) {
    body.append(el("p", "HERRAMIENTA FUNCIONAL / DATOS DE EJEMPLO", "meta"), el("h3", "Revisar un inventario"),
      el("p", "Pegá un CSV con las columnas sku y cantidad. El reporte detecta duplicados, cantidades vacías y valores inválidos. El cero se conserva como dato válido."));
    const label = el("label", "CSV de entrada", "field"), input = el("textarea"); input.id = "inventory";
    input.value = "sku,cantidad\nA104,4\nA104,7\nB230,\nC810,0"; label.append(input);
    const result = el("div"); result.setAttribute("aria-live","polite");
    body.append(label, btn("Analizar CSV", () => {
      result.replaceChildren();
      try {
        const rows = parseCsv(input.value);
        const headers = rows[0].map(value => value.trim().toLowerCase());
        if (headers.length !== 2 || headers[0] !== "sku" || headers[1] !== "cantidad") throw Error("Usá el encabezado sku,cantidad.");
        const records = rows.slice(1).map((row,index) => {
          if (row.length !== 2) throw Error("La fila " + (index+2) + " debe tener dos columnas.");
          return { row:index+2, sku:row[0].trim(), quantity:row[1].trim() };
        });
        const counts = new Map();
        records.forEach(record => counts.set(record.sku,(counts.get(record.sku) ?? 0)+1));
        const issues = records.map(record => {
          const reasons = [];
          if (!record.sku) reasons.push("SKU vacío");
          else if (counts.get(record.sku)>1) reasons.push("SKU duplicado");
          if (!record.quantity) reasons.push("Cantidad faltante");
          else if (!/^\d+$/.test(record.quantity) || !Number.isSafeInteger(Number(record.quantity))) reasons.push("Cantidad inválida: se espera un entero no negativo");
          return { ...record, reason:reasons.join(" / ") };
        }).filter(record => record.reason);
        result.append(el("p", records.length+" filas revisadas · "+issues.length+" con observaciones", "good"));
        if (!issues.length) return;
        const wrap = el("div", undefined, "table-wrap"), table = el("table"), thead = el("thead"), header = el("tr");
        ["Fila","SKU","Cantidad","Observación"].forEach(text => header.append(el("th",text)));
        thead.append(header); table.append(thead);
        const tbody = el("tbody");
        issues.forEach(item => {
          const row = el("tr");
          [item.row,item.sku||"(vacío)",item.quantity||"(vacío)",item.reason].forEach(text => row.append(el("td",String(text))));
          tbody.append(row);
        });
        table.append(tbody); wrap.append(table); result.append(wrap);
        result.append(btn("Descargar reporte CSV", () => {
          const rows = [["fila","sku","cantidad","observacion"],...issues.map(item => [item.row,item.sku,item.quantity,item.reason])];
          download("observaciones-inventario.csv","\ufeff"+rows.map(row => row.map(csvCell).join(",")).join("\r\n"),"text/csv;charset=utf-8");
        }));
      } catch(error) { result.append(el("p",error.message,"hint")); }
    },"accent"),result);
  },
  design(body) {
    body.append(el("p","PROTOTIPO / DISEÑO DE SISTEMAS","meta"),el("h3","Reconectar el circuito"),
      el("p","Girás una pieza por toque. Llevá la señal desde la entrada izquierda de la pieza 1 hasta la salida derecha de la pieza 9. Las piezas conectadas se iluminan."));
    const puzzle = el("div",undefined,"puzzle"), status = el("p"); status.setAttribute("role","status");
    const masks = [3,6,9,12,5,6,9,12,3]; let moves=0;
    function connected() {
      const reached=new Set();
      if (!(masks[0]&8)) return reached;
      const queue=[0]; reached.add(0);
      while(queue.length) {
        const current=queue.shift();
        for(const [delta,exit,entry] of [[-3,1,4],[1,2,8],[3,4,1],[-1,8,2]]) {
          const next=current+delta;
          if(next<0||next>8||((delta===1||delta===-1)&&Math.floor(next/3)!==Math.floor(current/3))) continue;
          if((masks[current]&exit)&&(masks[next]&entry)&&!reached.has(next)) { reached.add(next); queue.push(next); }
        }
      }
      return reached;
    }
    function render() {
      const reached=connected(), solved=reached.has(8)&&Boolean(masks[8]&2);
      puzzle.replaceChildren();
      masks.forEach((mask,index) => {
        const tile=btn(({3:"└",6:"┌",12:"┐",9:"┘",5:"│",10:"─"})[mask],() => {
          masks[index]=((masks[index]<<1)&15)|(masks[index]>>3); moves++; render(); puzzle.children[index].focus();
        },"tile"+(reached.has(index)?" powered":""));
        tile.setAttribute("aria-label","Girar pieza "+(index+1));
        const connections=[[1,"arriba"],[2,"derecha"],[4,"abajo"],[8,"izquierda"]].filter(([bit])=>mask&bit).map(([,name])=>name).join(" y ");
        tile.setAttribute("aria-description","Conexiones: "+connections+(reached.has(index)?". Con señal.":". Sin señal."));
        tile.title=connections; puzzle.append(tile);
      });
      status.textContent=(solved?"Circuito conectado.":"Buscando una ruta.")+" Giros: "+moves;
    }
    body.append(puzzle,status,el("h4","Qué diseño estoy mostrando"),
      el("p","Una regla simple, un objetivo visible y feedback inmediato. La señal muestra la consecuencia de cada giro. Podés experimentar y corregir sin reiniciar."),
      el("p","En soporte uso el mismo principio: el sistema conserva lo que cambiaste y la devolución considera las pruebas que hiciste."));
    render();
  },
  profile(body) {
    body.append(el("p","BARILOCHE, ARGENTINA","meta"),el("h3","Alejandro Jaufmann"),
      el("p","Trabajo en soporte IT y administración de sistemas. Me interesa resolver problemas de Windows y Linux, redes, VPN y entornos virtualizados. También exploro automatización y diseño videojuegos."),
      el("h4","Explorá cómo pienso"),
      el("p","Este laboratorio reúne un incidente de acceso, una herramienta de validación de datos y un puzzle de conexiones. Combina diagnóstico técnico, decisiones y experimentación."),
      el("p","Los escenarios y sus resultados son simulados. Las devoluciones del prototipo quedan abiertas a mi revisión antes de presentarlas como casos profesionales."));
    const row=el("div",undefined,"row"), github=el("a","GitHub"),contact=el("a","Contactarme");
    github.href="https://github.com/GardenTauren"; contact.href="mailto:octosecurity@proton.me"; row.append(github,contact); body.append(row);
  }
};
function parseCsv(source) {
  const text=source.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n");
  const rows=[]; let row=[],cell="",quoted=false,closed=false;
  for(let index=0;index<text.length;index++) {
    const char=text[index];
    if(char==='"') {
      if(quoted&&text[index+1]==='"') {cell+='"';index++;}
      else if(quoted) {quoted=false;closed=true;}
      else if(!cell&&!closed) quoted=true;
      else throw Error("Comillas inválidas en el CSV.");
    } else if(!quoted&&(char===","||char==="\n")) {
      row.push(cell);cell="";closed=false;
      if(char==="\n") {if(row.some(value=>value.trim())) rows.push(row);row=[];}
    } else {
      if(closed) throw Error("Hay texto después de una comilla de cierre.");
      cell+=char;
    }
  }
  if(quoted) throw Error("Falta cerrar una comilla en el CSV.");
  row.push(cell);if(row.some(value=>value.trim())) rows.push(row);
  if(!rows.length) throw Error("Pegá un CSV para empezar.");
  return rows;
}
function csvCell(value) {
  let safe=String(value);
  if(/^[=+@-]/.test(safe.trimStart())) safe="'"+safe;
  return '"'+safe.replace(/"/g,'""')+'"';
}
function download(name,content,type) {
  const url=URL.createObjectURL(new Blob([content],{type})),link=el("a");
  link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
document.querySelectorAll("[data-open]").forEach(trigger => trigger.addEventListener("click",()=>openApp(trigger.dataset.open,trigger)));
$("#reset").addEventListener("click",()=>$("#confirm-reset").showModal());
$("#confirm-reset").addEventListener("close",event => {
  if(event.target.returnValue!=="reset") return;
  sim.reset();terminalLines.splice(0,terminalLines.length,"OCTOSEC / LAB · Nuevo turno.","Escribí help para ver los comandos.");
  const output=$("#terminal-output");if(output) output.textContent=terminalLines.join("\n");
  sync();toast("Nuevo turno. El incidente vuelve a su estado inicial.");
});
