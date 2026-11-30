/* Fictitious lab. Commands never access the host or real networks. */
const INTERVIEW_QUESTIONS = [
  {
    id: "task",
    question: "¿Qué estabas intentando hacer?",
    answer: "Quería abrir la carpeta Equipo desde el acceso directo del escritorio para buscar una planilla. Estoy trabajando desde casa."
  },
  {
    id: "symptom",
    question: "¿Qué pasó exactamente? ¿Apareció algún mensaje?",
    answer: "El acceso directo no abre. Windows dice que no puede acceder a la ubicación de red. La VPN muestra que está conectada."
  },
  {
    id: "timeline",
    question: "¿Desde cuándo sucede? ¿Cuándo funcionó por última vez?",
    answer: "Hoy a la mañana empezó. Ayer usé esa misma carpeta desde la oficina y pude abrir los archivos."
  },
  {
    id: "frequency",
    question: "¿Te pasa siempre o con alguna operación?",
    answer: "Me pasa cada vez que intento abrir esa carpeta desde casa. Puedo navegar por internet y usar el correo."
  },
  {
    id: "scope",
    question: "¿A alguien más le ocurre?",
    answer: "Le pregunté a Marina, que está en la oficina, y ella pudo entrar. A mis otros compañeros remotos todavía no les pregunté."
  },
  {
    id: "reproduce",
    question: "¿Podés mostrarme cómo pasa?",
    answer: "Sí. Conecto la VPN, hago doble clic en Equipo y aparece el error. En las propiedades del acceso directo figura \\\\archivos.lab.example\\equipo. Esa es la ruta que uso siempre."
  }
];

class LabSimulation {
  constructor() { this.reset(); }
  reset() {
    this.asked = new Set();
    this.conversation = [{ speaker: "Sofía", text: "Hola. No puedo entrar a los archivos y necesito una planilla para trabajar. ¿Me ayudás?" }];
    this.interviewConfirmed = false;
    this.userConfirmed = false;
    this.hintsUsed = 0;
    this.dns = "domestic";
    this.verified = false;
    this.restarts = 0;
    this.evidence = new Set();
    this.events = ["Inicio del turno. Sofía solicita ayuda para acceder a los archivos."];
  }
  get interviewComplete() {
    return INTERVIEW_QUESTIONS.every(question => this.asked.has(question.id));
  }
  get closed() {
    return this.verified && this.userConfirmed;
  }
  askQuestion(id) {
    const question = INTERVIEW_QUESTIONS.find(item => item.id === id);
    if (!question || this.asked.has(id) || this.interviewConfirmed) return false;
    this.asked.add(id);
    this.conversation.push({ speaker: "Vos", text: question.question }, { speaker: "Sofía", text: question.answer });
    this.record("Entrevista · " + question.question + " / " + question.answer);
    return true;
  }
  confirmUnderstanding() {
    if (!this.interviewComplete || this.interviewConfirmed) return false;
    const summary = "Entonces, desde casa y con la VPN conectada, no podés abrir Equipo desde tu acceso directo. Pasa en cada intento, ayer funcionó en la oficina y Marina puede entrar desde ahí. Vimos cómo se reproduce y qué ruta estás usando. ¿Es así?";
    this.conversation.push({ speaker: "Vos", text: summary }, { speaker: "Sofía", text: "Sí, exactamente eso. Avisame qué necesitás que pruebe." });
    this.interviewConfirmed = true;
    this.record("Entrevista · Situación resumida y confirmada con Sofía antes de investigar.");
    return true;
  }
  confirmWithUser() {
    if (!this.interviewConfirmed || !this.verified || this.userConfirmed) return false;
    this.userConfirmed = true;
    this.conversation.push(
      { speaker: "Vos", text: "¿Podés abrir Equipo desde tu acceso directo y probar la planilla que necesitabas?" },
      { speaker: "Sofía", text: "Ahora abrió. Encontré la planilla y la pude abrir también. Gracias, puedo seguir trabajando." }
    );
    this.record("Cierre · Sofía reproduce la operación original y confirma que puede continuar trabajando.");
    return true;
  }
  requestHint() {
    if (!this.interviewConfirmed || this.closed) return "";
    const hints = [
      "Compará lo que ocurre al usar el nombre del recurso con lo que ocurre al usar su dirección IP. El inventario del puesto tiene las referencias.",
      "Identificá qué servidor responde cuando el cliente consulta el nombre interno. Contrastalo con la configuración del puesto y el inventario.",
      "Después de intervenir, repetí la operación original y pedile a Sofía que vuelva a probar su acceso directo."
    ];
    const hint = hints[Math.min(this.hintsUsed, hints.length - 1)];
    this.hintsUsed += 1;
    this.record("Ayuda opcional · " + hint);
    return hint;
  }
  record(text) { this.events.push(text); }
  command(raw) {
    const command = raw.trim().replace(/\s+/g, " ").toLowerCase();
    if (!command) return "";
    if (!this.interviewConfirmed) return "Primero conversá con Sofía y confirmá qué pasó antes de investigar el equipo.";
    this.record("Terminal · " + raw.trim());
    if (["help", "ayuda"].includes(command)) return "Referencia del puesto: ipconfig, route, ping, nslookup, Test-NetConnection y open. Podés consultar help seguido del nombre de una herramienta para ver su sintaxis.";
    const references = {
      "help ipconfig": "ipconfig /all — consultar interfaces y servidores DNS.",
      "help route": "route print — consultar la tabla de rutas.",
      "help ping": "ping <dirección> — probar respuesta ICMP.",
      "help nslookup": "nslookup <nombre> — consultar la resolución de un nombre.",
      "help test-netconnection": "Test-NetConnection <dirección> -Port <puerto> — probar un puerto TCP.",
      "help open": "open <ruta UNC> — intentar abrir un recurso compartido."
    };
    if (references[command]) return references[command];
    if (["ipconfig", "ipconfig /all"].includes(command)) {
      this.evidence.add("config");
      return "Adaptador VPN OCTOSEC-LAB\nIPv4: 10.42.0.50\nMáscara: 255.255.255.0\nDNS: " + (this.dns === "internal" ? "10.42.0.10 (interno)" : "192.168.1.1 (doméstico)");
    }
    if (command === "route print") {
      this.evidence.add("route");
      return "Destino          Máscara          Interfaz\n10.42.0.0        255.255.255.0    VPN OCTOSEC-LAB\n\nLa ruta está instalada.";
    }
    if (command === "ping 10.42.0.20") {
      this.evidence.add("ip");
      return "Respuesta de 10.42.0.20. ICMP permitido en este lab.\nRecibidos: 4 / Perdidos: 0\n\nVerificaste conectividad IP. Falta comprobar el servicio.";
    }
    if (command === "test-netconnection 10.42.0.20 -port 445") {
      this.evidence.add("service");
      return "ComputerName: 10.42.0.20\nRemotePort: 445\nTcpTestSucceeded: True\n\nEl servidor acepta conexiones al puerto SMB.";
    }
    if (command === "nslookup archivos.lab.example") {
      this.evidence.add("dns");
      return this.dns === "internal"
        ? "Servidor: 10.42.0.10\nNombre: archivos.lab.example\nAddress: 10.42.0.20"
        : "Servidor: 192.168.1.1\nRespuesta: NXDOMAIN\n\nEl DNS doméstico no tiene este registro interno.";
    }
    if (command === "open \\\\10.42.0.20\\equipo") {
      this.evidence.add("share");
      return "Acceso permitido a \\\\10.42.0.20\\equipo\n\nDocumentos/\nInventario.csv\n\nLas credenciales de Sofía permiten leer el recurso en esta simulación.";
    }
    if (command === "open \\\\archivos.lab.example\\equipo") {
      if (this.dns !== "internal") return "No se encuentra el nombre del servidor. La carpeta sigue inaccesible por esta ruta.";
      this.verified = true;
      this.record("Verificación técnica · El recurso abre por la ruta original desde el puesto de soporte.");
      return "Acceso permitido a \\\\archivos.lab.example\\equipo\n\nDocumentos/\nInventario.csv\n\nVERIFICACIÓN TÉCNICA CORRECTA · Falta confirmar la recuperación con Sofía.";
    }
    return "Comando fuera de este laboratorio. La referencia de herramientas está disponible como ayuda opcional.";
  }
  setDns(value) {
    if (!this.interviewConfirmed || !["domestic", "internal"].includes(value)) return;
    this.dns = value;
    this.verified = false;
    this.userConfirmed = false;
    this.record("Configuración · DNS del cliente VPN cambiado a " + (value === "internal" ? "10.42.0.10 (interno)." : "192.168.1.1 (doméstico)."));
  }
  restartServer() {
    if (!this.interviewConfirmed) return;
    this.restarts += 1;
    this.verified = false;
    this.userConfirmed = false;
    this.record("Intervención · Servidor reiniciado. Se interrumpieron las sesiones simuladas de otros usuarios. La configuración DNS no cambió.");
  }
  debrief() {
    if (!this.closed) return "El caso sigue abierto. Falta verificar la recuperación y confirmarla con Sofía.";
    const parts = [
      "Primero hablaste con Sofía sobre la tarea, el síntoma, el momento, la frecuencia, el alcance y la reproducción. Resumiste lo que entendiste y ella lo confirmó. Ese fue el punto de partida de la investigación.",
      this.evidence.has("share")
        ? "Probaste la carpeta por IP y comprobaste que Sofía podía acceder. Eso aportó evidencia sobre conectividad, servicio y permisos."
        : "Abrir la carpeta por IP habría permitido comprobar el acceso al recurso con las credenciales de Sofía."
    ];
    if (this.evidence.has("dns")) parts.push("La consulta DNS te permitió identificar qué servidor respondía y qué ocurría con el nombre interno.");
    if (this.evidence.has("ip") && !this.evidence.has("service") && !this.evidence.has("share")) parts.push("El ping confirmó conectividad IP. Para comprobar el servicio, también podés probar el puerto 445 o abrir la carpeta.");
    if (this.restarts) parts.push("Reiniciaste el servidor " + this.restarts + " vez/veces. La bitácora registra la interrupción que causó. Podés revisar si había evidencia para justificarla.");
    parts.push(this.evidence.size === 0
      ? "Cambiaste la configuración antes de reunir evidencia. Podés repetir el caso y comparar qué aporta cada prueba."
      : "La verificación final con la ruta habitual de Sofía confirmó la recuperación.");
    if (this.hintsUsed) parts.push("Consultaste ayuda opcional " + this.hintsUsed + " vez/veces. La bitácora conserva qué pistas usaste.");
    parts.push("Volviste a hablar con Sofía y confirmó que pudo completar la operación original.");
    return parts.join("\n\n");
  }
}
if (typeof module !== "undefined") module.exports = { LabSimulation, INTERVIEW_QUESTIONS };
