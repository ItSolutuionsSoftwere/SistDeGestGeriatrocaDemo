// Preload para Node 24 + firebase-tools@14 (node-fetch@2).
// Node >= 19 activa keepAlive en los agentes http/https por defecto; node-fetch@2
// queda inconsistente con eso y corta las respuestas ("Premature close").
// Desactivamos keepAlive para que las llamadas salgan bien.
'use strict';

const http = require('http');
const https = require('https');

http.globalAgent.keepAlive = false;
https.globalAgent.keepAlive = false;
