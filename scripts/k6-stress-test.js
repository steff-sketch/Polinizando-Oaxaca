import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Script k6 para prueba de carga de 1,000 usuarios concurrentes sobre Cloudflare Pages
// Uso: k6 run -e BASE_URL=https://tu-sitio.pages.dev scripts/k6-stress-test.js

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const errorRate = new Rate('errores_http');
export const ttfbTrend = new Trend('ttfb_ms');

export const options = {
  stages: [
    { duration: '30s', target: 200 },   // Calentamiento
    { duration: '1m', target: 1000 },   // Pico de 1,000 usuarios concurrentes
    { duration: '1m', target: 1000 },   // Sostenimiento
    { duration: '30s', target: 0 },     // Enfriamiento
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],       // Menos de 1% de errores
    http_req_duration: ['p(95)<500'],     // 95% de respuestas bajo 500 ms
    ttfb_ms: ['p(95)<300'],               // TTFB p95 bajo 300 ms en CDN Cloudflare
  },
};

export default function () {
  const resHome = http.get(`${BASE_URL}/`);
  ttfbTrend.add(resHome.timings.waiting);

  const ok = check(resHome, {
    'estado 200 en portada': (r) => r.status === 200,
    'sin error 5xx': (r) => r.status < 500,
    'contiene título Polinizando Oaxaca': (r) => r.body && r.body.includes('Polinizando Oaxaca'),
  });

  errorRate.add(!ok);
  sleep(1);
}
