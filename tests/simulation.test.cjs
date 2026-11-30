const { test } = require('node:test');
const assert = require('node:assert/strict');
const { LabSimulation, INTERVIEW_QUESTIONS } = require('../public/simulation.js');

function completeInterview(lab) {
  for (const question of INTERVIEW_QUESTIONS) lab.askQuestion(question.id);
  assert.equal(lab.confirmUnderstanding(), true);
}

test('la entrevista protege todas las intervenciones y requiere confirmar lo entendido', () => {
  const lab = new LabSimulation();
  assert.match(lab.command('ipconfig /all'), /Primero conversá/);
  lab.setDns('internal');
  lab.restartServer();
  assert.equal(lab.dns, 'domestic');
  assert.equal(lab.restarts, 0);
  assert.equal(lab.evidence.size, 0);
  assert.equal(lab.confirmUnderstanding(), false);
  assert.equal(lab.askQuestion('invalid'), false);
  const questions = [...INTERVIEW_QUESTIONS].reverse();
  for (const question of questions) {
    assert.equal(lab.askQuestion(question.id), true);
    assert.equal(lab.askQuestion(question.id), false);
  }
  assert.equal(lab.asked.size, 6);
  assert.equal(lab.interviewConfirmed, false);
  assert.match(lab.command('ping 10.42.0.20'), /Primero conversá/);
  assert.equal(lab.confirmUnderstanding(), true);
  assert.equal(lab.confirmUnderstanding(), false);
  assert.match(lab.command('ipconfig /all'), /10.42.0.50/);
});

test('el cierre exige verificación técnica y confirmación de la usuaria', () => {
  const lab = new LabSimulation();
  completeInterview(lab);
  assert.match(lab.command('nslookup archivos.lab.example'), /NXDOMAIN/);
  assert.match(lab.command('open \\\\10.42.0.20\\equipo'), /Acceso permitido/);
  lab.setDns('internal');
  assert.equal(lab.verified, false);
  assert.equal(lab.confirmWithUser(), false);
  assert.match(lab.command('open \\\\archivos.lab.example\\equipo'), /VERIFICACIÓN TÉCNICA/);
  assert.equal(lab.verified, true);
  assert.equal(lab.closed, false);
  assert.equal(lab.confirmWithUser(), true);
  assert.equal(lab.closed, true);
  assert.match(lab.debrief(), /Primero hablaste con Sofía/);
  assert.match(lab.debrief(), /Probaste la carpeta por IP/);
  assert.match(lab.events.at(-1), /confirma que puede continuar/);
  lab.command('open \\\\archivos.lab.example\\equipo');
  assert.equal(lab.closed, true);
  lab.setDns('domestic');
  assert.equal(lab.verified, false);
  assert.equal(lab.closed, false);
  assert.equal(lab.confirmWithUser(), false);
});

test('reinicio y reset conservan consecuencias y reinician la conversación', () => {
  const lab = new LabSimulation();
  completeInterview(lab);
  lab.restartServer();
  assert.equal(lab.dns, 'domestic');
  assert.equal(lab.verified, false);
  assert.match(lab.events.at(-1), /Se interrumpieron/);
  assert.match(lab.command('nslookup archivos.lab.example'), /NXDOMAIN/);
  lab.requestHint();
  assert.equal(lab.hintsUsed, 1);
  lab.reset();
  assert.equal(lab.restarts, 0);
  assert.equal(lab.events.length, 1);
  assert.equal(lab.conversation.length, 1);
  assert.equal(lab.evidence.size, 0);
  assert.equal(lab.asked.size, 0);
  assert.equal(lab.hintsUsed, 0);
  assert.equal(lab.interviewConfirmed, false);
  assert.equal(lab.userConfirmed, false);
});

test('referencia opcional sin objetivos resueltos y ayudas registradas', () => {
  const lab = new LabSimulation();
  assert.equal(lab.requestHint(), '');
  completeInterview(lab);
  const help = lab.command('help');
  assert.doesNotMatch(help, /10\.42|archivos\.lab/);
  assert.match(lab.command('help ping'), /<dirección>/);
  lab.setDns('invalid');
  assert.equal(lab.dns, 'domestic');
  assert.match(lab.command('rm -rf /'), /fuera de este laboratorio/);
  const hint = lab.requestHint();
  assert.match(hint, /Compará/);
  assert.match(lab.events.at(-1), /Ayuda opcional/);
});
