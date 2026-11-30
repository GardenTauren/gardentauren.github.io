const $ = (selector, root = document) => root.querySelector(selector);
const sim = new LabSimulation();
const windows = new Map();
let topLayer = 20;
let toastTimeout;
const terminalLines = [];
const shareByName = "\\\\archivos.lab.example\\equipo";
let dialogueGeneration = 0;

async function enrichAnswer(questionId, reply, generation) {
  const endpoint = window.LAB_SERVICES?.dialogueEndpoint;
  if (typeof endpoint !== "string" || !/^https:\/\/[^/]+\.workers\.dev\/reply$/.test(endpoint)) return;
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId }),
      signal: AbortSignal.timeout(6000)
    });
    if (!response.ok) return;
    const data = await response.json();
    if (generation !== dialogueGeneration || !sim.conversation.includes(reply)) return;
    if (typeof data.flavor === "string" && data.flavor.length <= 160) {
      reply.flavor = data.flavor;
      refresh("ticket");
    }
  } catch { /* Authored conversation remains fully playable offline. */ }
}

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
  if (["terminal", "network"].includes(id) && !sim.interviewConfirmed) {
    toast("Primero hablá con Sofía y confirmá qué pasó.");
    openApp("ticket", trigger);
    return;
  }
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
  document.body.classList.toggle("resolved", sim.closed);
  $("#shift-status").textContent = sim.closed
    ? "CASO CERRADO"
    : sim.verified ? "FALTA CONFIRMACIÓN" : sim.interviewConfirmed ? "INVESTIGANDO" : "CONSULTA RECIBIDA";
  document.dispatchEvent(new CustomEvent("lab-state", { detail: { verified: sim.closed, dns: sim.dns, interviewReady: sim.interviewConfirmed } }));
  ["journal","network","ticket"].forEach(refresh);
}
function runCommand(raw) {
  if (raw.trim().toLowerCase() === "clear") terminalLines.splice(0);
  else {
    const wasVerified = sim.verified;
    const result = sim.command(raw);
    if (raw.trim()) terminalLines.push("lab> " + raw.trim(), result, "");
    if (!wasVerified && sim.verified) toast("Verificación técnica correcta. Pedile a Sofía que vuelva a probar desde el ticket.");
  }
  const output = $("#terminal-output");
  if (output) { output.textContent = terminalLines.join("\n"); output.scrollTop = output.scrollHeight; }
  sync();
}
const go = id => () => openApp(id);
const renderers = {
  ticket(body) {
    body.append(
      el("p", "SOPORTE REMOTO · CASO SIMULADO", "meta"),
      el("h3", "«No puedo entrar a los archivos.»"),
      el("p", "Sofía necesita ayuda. Conversá con ella para entender qué pasó y cómo pasó.")
    );
    const chat = el("div", undefined, "chat-log");
    chat.setAttribute("aria-label", "Conversación con Sofía");
    sim.conversation.forEach(message => {
      const turn = el("div", undefined, "chat-turn" + (message.speaker === "Vos" ? " from-player" : ""));
      turn.append(el("strong", message.speaker), el("p", message.text));
      if (message.flavor) turn.append(el("p", message.flavor, "character-flavor"));
      chat.append(turn);
    });
    body.append(chat);
    if (!sim.interviewConfirmed) {
      const choices = el("div", undefined, "interview-choices");
      INTERVIEW_QUESTIONS.filter(question => !sim.asked.has(question.id)).forEach(question => {
        const choice = btn(question.question, () => {
          sim.askQuestion(question.id);
          enrichAnswer(question.id, sim.conversation.at(-1), dialogueGeneration);
          sync();
          const current = windows.get("ticket");
          const log = $(".chat-log", current);
          log.scrollTop = log.scrollHeight;
          $("[data-question], .confirm-interview", current)?.focus();
        });
        choice.dataset.question = question.id;
        choices.append(choice);
      });
      body.append(choices);
      if (sim.interviewComplete) {
        body.append(btn("Resumir lo entendido y confirmarlo con Sofía", () => {
          sim.confirmUnderstanding();
          sync();
          $(".investigate", windows.get("ticket"))?.focus();
          toast("Situación confirmada. El puesto de diagnóstico está disponible.");
        }, "accent confirm-interview"));
      }
      return;
    }
    const row = el("div", undefined, "row");
    row.append(
      btn("Ir a la terminal", go("terminal"), "accent investigate"),
      btn("Inspeccionar el puesto", go("network")),
      btn("Consultar bitácora", go("journal"))
    );
    body.append(row);
    if (sim.verified && !sim.closed) {
      body.append(
        el("p", "La comprobación técnica respondió correctamente. Falta confirmar que Sofía puede continuar trabajando.", "hint"),
        btn("Pedirle a Sofía que vuelva a probar", () => {
          sim.confirmWithUser();
          sync();
          $("h4", windows.get("ticket"))?.focus();
          toast("Sofía pudo completar su tarea. El caso está cerrado.");
        }, "accent")
      );
    }
    if (sim.closed) {
      const heading = el("h4", "Mi devolución técnica");
      heading.tabIndex = -1;
      body.append(heading, el("p", "Mi primer paso es hablar con la usuaria: saber qué intentaba hacer, qué pasó, desde cuándo, si se repite, a quién afecta y cómo reproducirlo. Con ese contexto empieza la investigación. En este escenario, la carpeta abre por IP, pero falla por nombre cuando el cliente consulta el DNS doméstico. Después del ajuste se verifica la ruta original y Sofía confirma que puede trabajar."), el("h4", "Sobre tu recorrido"));
      sim.debrief().split("\n\n").forEach(text => body.append(el("p", text)));
    } else {
      const help = el("details", undefined, "optional-help");
      help.append(el("summary", "Ayuda opcional"));
      const hint = el("p", "");
      help.append(
        el("p", "Podés pedir pistas graduales si te trabás. Su uso queda en la bitácora."),
        btn("Pedir una pista", () => {
          hint.textContent = sim.requestHint();
          refresh("journal");
        }), hint
      );
      body.append(help);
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
    const reference = el("details", undefined, "optional-help");
    reference.append(
      el("summary", "Referencia de herramientas"),
      el("p", "Esta terminal simula un conjunto acotado de herramientas. La referencia muestra sintaxis general y queda registrada como ayuda opcional.")
    );
    reference.append(btn("Consultar referencia", () => {
      sim.record("Ayuda opcional · Referencia de herramientas consultada.");
      const manual = el("pre", [
        "ipconfig /all — interfaces y DNS configurado",
        "route print — tabla de rutas",
        "ping <dirección> — respuesta ICMP",
        "nslookup <nombre> — resolución de nombres",
        "Test-NetConnection <dirección> -Port <puerto> — conexión TCP",
        "open <ruta UNC> — abrir un recurso",
        "clear — limpiar la terminal"
      ].join("\n"));
      reference.replaceChildren(el("summary", "Referencia de herramientas"), manual);
      refresh("journal");
    }));
    body.append(reference);
  },
  network(body) {
    body.append(el("p", "TOPOLOGÍA DEL ESCENARIO", "meta"), el("h3", "Seguí la conexión"));
    const map = el("div", undefined, "map"), line = el("div", undefined, "map-line");
    ["Notebook","Túnel VPN","Servidor SMB"].forEach((name, index) => {
      const node = el("div", name, "node");
      node.append(el("small", ["10.42.0.50","Ruta instalada","10.42.0.20"][index]));
      if (index) line.append(el("span", "", "wire")); line.append(node);
    });
    map.append(line, el("p", "DNS configurado en el cliente · " + (sim.dns === "internal" ? "10.42.0.10" : "192.168.1.1"), "dns-status"));
    body.append(map);
    const inventory = el("details", undefined, "optional-help");
    inventory.append(el("summary", "Inventario y notas del puesto"));
    inventory.append(el("p", "Servidor de archivos: archivos.lab.example · 10.42.0.20 · recurso Equipo · servicio SMB/TCP 445. Directorio DNS interno: 10.42.0.10. El acceso directo de Sofía fue registrado en la entrevista."));
    body.append(inventory);
    const label = el("label", "DNS del cliente VPN", "field"), select = el("select"); select.id = "dns";
    [["domestic","192.168.1.1"],["internal","10.42.0.10"]].forEach(([value,text]) => {
      const option = el("option", text); option.value = value; option.selected = sim.dns === value; select.append(option);
    });
    label.append(select); body.append(label);
    body.append(el("p", "El ajuste representa la configuración del cliente. En un entorno real depende de la solución VPN y de las políticas de DNS.", "meta"));
    const row = el("div", undefined, "row");
    row.append(btn("Aplicar DNS", () => { sim.setDns(select.value); sync(); toast("Cambio de configuración registrado."); }, "accent"),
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
  sim.reset();
  dialogueGeneration++;
  terminalLines.splice(0);
  for (const id of ["terminal", "network"]) {
    windows.get(id)?.remove();
    windows.delete(id);
  }
  const output=$("#terminal-output");if(output) output.textContent=terminalLines.join("\n");
  sync();toast("Nuevo turno. El incidente vuelve a su estado inicial.");
});
