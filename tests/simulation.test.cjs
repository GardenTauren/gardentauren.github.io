const { test } = require('node:test');
const assert = require('node:assert/strict');
const { LabSimulation } = require('../public/simulation.js');

test('el cambio de DNS exige verificar el recurso por nombre', () => {
  const lab = new LabSimulation();
  assert.match(lab.command('nslookup archivos.lab.example'), /NXDOMAIN/);
  assert.match(lab.command('open \\\\10.42.0.20\\equipo'), /Acceso permitido/);
  assert.equal(lab.verified, false);
  lab.setDns('internal');
  assert.equal(lab.verified, false);
  assert.match(lab.command('open \\\\archivos.lab.example\\equipo'), /VERIFICACIÓN COMPLETA/);
  assert.equal(lab.verified, true);
  assert.match(lab.debrief(), /Probaste la carpeta por IP/);
  lab.setDns('domestic');
  assert.equal(lab.verified, false);
});
test('el reinicio conserva la causa y deja una consecuencia registrada', () => {
  const lab = new LabSimulation();
  lab.restartServer();
  assert.equal(lab.dns, 'domestic');
  assert.equal(lab.verified, false);
  assert.match(lab.events.at(-1), /Se interrumpieron/);
  assert.match(lab.debrief(), /Reiniciaste el servidor/);
  lab.reset();
  assert.equal(lab.restarts, 0);
  assert.equal(lab.events.length, 1);
  assert.equal(lab.evidence.size, 0);
});
test('comandos desconocidos y valores DNS inválidos preservan la configuración', () => {
  const lab = new LabSimulation();
  lab.setDns('invalid');
  assert.equal(lab.dns, 'domestic');
  assert.match(lab.command('rm -rf /'), /fuera de este laboratorio/);
  assert.equal(lab.verified, false);
});
