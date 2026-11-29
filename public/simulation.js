/* Fictitious lab. Commands never access the host or real networks. */
class LabSimulation {
  constructor() { this.reset(); }
  reset() {
    this.dns = "domestic";
    this.verified = false;
    this.restarts = 0;
    this.evidence = new Set();
    this.events = ["Inicio del turno. Sofía informa que la VPN conecta, pero la carpeta no abre por nombre."];
  }
  record(text) { this.events.push(text); }
  command(raw) {
    const command = raw.trim().replace(/\s+/g, " ").toLowerCase();
    if (!command) return "";
    this.record("Terminal · " + raw.trim());
    if (["help", "ayuda"].includes(command)) return [
      "Comandos del laboratorio", "", "ipconfig /all", "route print",
      "ping 10.42.0.20", "nslookup archivos.lab.example",
      "Test-NetConnection 10.42.0.20 -Port 445",
      "open \\\\10.42.0.20\\equipo", "open \\\\archivos.lab.example\\equipo",
      "", "El DNS se configura desde Red. clear limpia la pantalla."
    ].join("\n");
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
      this.record("Verificación · Sofía abre la carpeta usando su ruta habitual.");
      return "Acceso permitido a \\\\archivos.lab.example\\equipo\n\nDocumentos/\nInventario.csv\n\nVERIFICACIÓN COMPLETA · Acceso recuperado.";
    }
    return "Comando fuera de este laboratorio. Escribí help para ver los disponibles.";
  }
  setDns(value) {
    if (!["domestic", "internal"].includes(value)) return;
    this.dns = value;
    this.verified = false;
    this.record("Configuración · DNS del cliente VPN cambiado a " + (value === "internal" ? "10.42.0.10 (interno)." : "192.168.1.1 (doméstico)."));
  }
  restartServer() {
    this.restarts += 1;
    this.verified = false;
    this.record("Intervención · Servidor reiniciado. Se interrumpieron las sesiones simuladas de otros usuarios. La configuración DNS no cambió.");
  }
  debrief() {
    const parts = [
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
    return parts.join("\n\n");
  }
}
if (typeof module !== "undefined") module.exports = { LabSimulation };
