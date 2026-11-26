const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.text({ type: '*/*', limit: '1mb' }));

// --- Buzones normales (request-response) ---
let user0Data = "";      // Satélite -> Núcleo (datos a procesar)
let nucleoData = "";     // Núcleo -> Satélite (resultado procesado)
let user0Timestamp = 0;
let nucleoTimestamp = 0;
let sateliteIniciado = false;
let nucleoEscuchando = false;

// --- Buzones RTT (medición inicial) ---
let rttPing = null;
let rttPong = null;

// --- Salud ---
app.get('/ping', (req, res) => {
  res.status(200).send("SERVIDOR_LISTO");
});

app.get('/api/estado', (req, res) => {
  res.status(200).json({
    sateliteIniciado,
    nucleoEscuchando,
    hayParaNucleo: user0Data.length > 0,
    hayParaSatelite: nucleoData.length > 0,
    hayRttPing: rttPing !== null,
    hayRttPong: rttPong !== null,
    user0Timestamp,
    nucleoTimestamp,
    serverTime: Date.now()
  });
});

// --- Satélite (User0) ---
app.post('/api/satelite', (req, res) => {
  const contenido = req.body || "";
  if (contenido === "") {
    nucleoData = "";       // limpiar respuesta ya leída
  } else {
    user0Data = contenido;
    user0Timestamp = Date.now();
    sateliteIniciado = true;
  }
  res.status(200).send("OK");
});

app.get('/api/satelite', (req, res) => {
  res.status(200).send(nucleoData);
});

// --- Núcleo ---
app.post('/api/nucleo', (req, res) => {
  nucleoData = req.body || "";
  nucleoTimestamp = Date.now();
  res.status(200).send("OK");
});

app.get('/api/nucleo', (req, res) => {
  const datos = user0Data;
  user0Data = "";          // consumir (cada mensaje se procesa una vez)
  res.status(200).send(datos);
});

app.get('/api/nucleo/peek', (req, res) => {
  res.status(200).send(user0Data);
});

// --- Núcleo: marcar escucha activa ---
app.post('/api/nucleo/escuchando', (req, res) => {
  nucleoEscuchando = (req.body === "1");
  res.status(200).send("OK");
});

// --- Handshake RTT ---
app.post('/api/rtt/ping', (req, res) => {
  rttPing = req.body || "";
  res.status(200).send("OK");
});

app.get('/api/rtt/ping', (req, res) => {
  const v = rttPing;
  rttPing = null;
  res.status(200).send(v || "");
});

app.post('/api/rtt/pong', (req, res) => {
  rttPong = req.body || "";
  res.status(200).send("OK");
});

app.get('/api/rtt/pong', (req, res) => {
  const v = rttPong;
  rttPong = null;
  res.status(200).send(v || "");
});

// --- Reset ---
function reset() {
  user0Data = "";
  nucleoData = "";
  user0Timestamp = 0;
  nucleoTimestamp = 0;
  sateliteIniciado = false;
  nucleoEscuchando = false;
  rttPing = null;
  rttPong = null;
}
app.delete('/api/reset', (req, res) => { reset(); res.status(200).send("Buzones reseteados."); });
app.post('/api/reset',   (req, res) => { reset(); res.status(200).send("Buzones reseteados."); });

app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));