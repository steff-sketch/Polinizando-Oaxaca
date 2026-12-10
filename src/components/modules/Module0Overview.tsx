import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  ArrowRight,
  Download,
  Info,
  ShieldAlert,
  Users,
} from 'lucide-react';
import type { OverviewData, SourceCitation } from '../../types/dashboard';
import {
  exportToCsv,
  formatMxn,
  type PrintableReportData,
} from '../../utils/exportUtils';
import {
  type FinancingStressInput,
  type FinancingStressResult,
} from '../../utils/stressEngine';
import {
  EvidenceCitationButton,
  SemaphoreBadge,
  StressPanelShell,
} from '../ui/SharedUI';

interface Module0Props {
  data: OverviewData;
  fuentes: SourceCitation[];
  financingInput: FinancingStressInput;
  onChangeFinancingInput: (next: FinancingStressInput) => void;
  financingResult: FinancingStressResult;
  onResetFinancing: () => void;
  onPrintReport: (report: PrintableReportData) => void;
  onNavigateModule: (id: 'm1' | 'm2' | 'm3' | 'resiliencia') => void;
}

export default function Module0Overview({
  data,
  fuentes,
  financingInput,
  onChangeFinancingInput,
  financingResult,
  onResetFinancing,
  onPrintReport,
  onNavigateModule,
}: Module0Props) {
  const [activeChainIdx, setActiveChainIdx] = useState<number>(0);

  const chartData = financingResult.porAnio.map((row) => ({
    anio: row.anio,
    Requerido: row.requerido,
    'Asignado / Confirmado': row.confirmado,
    Brecha: row.brecha,
    'Recibido real': 0,
  }));

  const handleExportTableCsv = () => {
    exportToCsv(
      'M0_resumen_financiero_2026_2028.csv',
      ['Año', 'Actividades', 'Requerido (MXN)', 'Asignado / Confirmado (MXN)', '% Asignado / Confirmado', 'Brecha (MXN)', 'Recibido real (MXN)', 'Nota'],
      data.resumenAnual.map((r) => [
        r.anio,
        r.clave,
        r.requerido,
        r.confirmadoPlan,
        `${r.porcentajeConfirmado}%`,
        r.brecha,
        r.recibido,
        r.nota,
      ])
    );
  };

  const handleExportScenarioCsv = () => {
    exportToCsv(
      'M0_estres_financiamiento.csv',
      ['Año', 'Requerido (MXN)', 'Confirmado Simulado (MXN)', '% Cobertura', 'Brecha Simulada (MXN)', 'Recibido Real (MXN)', 'Semáforo'],
      financingResult.porAnio.map((r) => [
        r.anio,
        r.requerido,
        r.confirmado,
        `${r.porcentaje}%`,
        r.brecha,
        0,
        r.semaforo,
      ])
    );
  };

  const handleExportScenarioPdf = () => {
    onPrintReport({
      titulo: 'Prueba de Estrés · Financiamiento Plurianual (2026–2028)',
      modulo: 'M0. Portada / Visión de Conjunto',
      fecha: data.corteInformacion,
      esSimulado: financingResult.isModified,
      semaforo: financingResult.semaforoGlobal,
      resumen: financingResult.explicacion,
      formula: financingResult.formula,
      metricas: [
        { etiqueta: 'Plan total requerido', valor: formatMxn(financingResult.requeridoTotal) },
        { etiqueta: 'Asignado / Confirmado', valor: `${formatMxn(financingResult.confirmadoTotal)} (${financingResult.porcentajeTotal}%)` },
        { etiqueta: 'Por obtener vía donantes buyer persona (A, B y C)', valor: formatMxn(financingResult.brechaTotal) },
        { etiqueta: 'Recibido real', valor: '$0 MXN' },
      ],
      tabla: {
        encabezados: ['Año', 'Requerido', 'Asignado / Confirmado', '% Asignado / Confirmado', 'Por obtener vía donantes buyer persona (A, B y C)', 'Semáforo'],
        filas: financingResult.porAnio.map((r) => [
          r.anio,
          formatMxn(r.requerido),
          formatMxn(r.confirmado),
          `${r.porcentaje}%`,
          formatMxn(r.brecha),
          r.semaforo,
        ]),
      },
    });
  };

  return (
    <div className="space-y-8">
      {/* Portada Editorial */}<DisponibilidadProyectada />
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-6 shadow-sm">
        <div className="lg:col-span-8 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <p className="text-xs tracking-wide text-[#6B4423] dark:text-[#E5B88B] font-medium">
              Polinizando Oaxaca A.C. · Oriente del Istmo de Tehuantepec · Corte {data.corteInformacion}
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold text-[#1A4D2E] dark:text-[#D9F2DF] leading-tight">
              Cuando la floración coincide con la fumigación
            </h2>
            <p className="text-sm sm:text-base text-[#44403C] dark:text-[#D6D3CD] max-w-2xl leading-relaxed">
              Tablero integral de diagnóstico, planeación estratégica-operativa y procuración de fondos (2026–2028). Distingue siempre entre{' '}
              <strong className="font-semibold text-[#1C1917] dark:text-white">asignado en plan</strong> y{' '}
              <strong className="font-semibold text-[#991B1B] dark:text-[#FCA5A5]">recibido real ($0 a la fecha)</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigateModule('m1')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1A4D2E] text-white rounded-lg hover:bg-[#143B23] transition-colors"
            >
              <span>Explorar Diagnóstico (M1)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateModule('m2')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg hover:bg-[#F5F2EB] dark:hover:bg-[#232921] transition-colors"
            >
              <span>POA y Gobernanza (M2)</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateModule('m3')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg hover:bg-[#F5F2EB] dark:hover:bg-[#232921] transition-colors"
            >
              <span>Procuración e Hipótesis (M3)</span>
            </button>
            <EvidenceCitationButton
              fuenteIds={[20, 21]}
              grado="A"
              fuentes={fuentes}
            />
          </div>
        </div>

        {/* Ilustración vectorial editorial del corredor */}
        <div className="lg:col-span-4 bg-[#F5F1E6] dark:bg-[#1E241C] border border-[#E5DEC9] dark:border-[#2F372D] rounded-lg p-4 flex flex-col justify-between">
          <svg
            viewBox="0 0 320 170"
            className="w-full h-36"
            role="img"
            aria-label="Esquema editorial del cruce entre floración del mango, apicultura y ventana de 72 horas en 5 municipios"
          >
            <rect x="0" y="0" width="320" height="170" rx="8" fill="none" />
            <path d="M16 135 Q 90 105 160 128 T 304 120" stroke="#1A4D2E" strokeWidth="2.5" fill="none" strokeOpacity="0.35" />
            <circle cx="72" cy="82" r="34" fill="#FDE68A" fillOpacity="0.45" stroke="#B45309" strokeWidth="1.5" />
            <circle cx="160" cy="82" r="34" fill="#BBF7D0" fillOpacity="0.45" stroke="#1A4D2E" strokeWidth="1.5" />
            <circle cx="248" cy="82" r="34" fill="#D6C3AE" fillOpacity="0.45" stroke="#6B4423" strokeWidth="1.5" />
            <text x="72" y="78" textAnchor="middle" fontSize="11" fontWeight="600" fill="#78350F">Dic – Mar</text>
            <text x="72" y="93" textAnchor="middle" fontSize="9.5" fill="#78350F">Floración</text>
            <text x="160" y="78" textAnchor="middle" fontSize="11" fontWeight="600" fill="#14532D">40,000 ha</text>
            <text x="160" y="93" textAnchor="middle" fontSize="9.5" fill="#14532D">Malatión 2026</text>
            <text x="248" y="78" textAnchor="middle" fontSize="11" fontWeight="600" fill="#5C3D24">72 h</text>
            <text x="248" y="93" textAnchor="middle" fontSize="9.5" fill="#5C3D24">Aviso protocolo</text>
            <text x="160" y="24" textAnchor="middle" fontSize="10" fontWeight="600" fill="#44403C">
              5 municipios · Oriente del Istmo de Tehuantepec
            </text>
            <text x="160" y="154" textAnchor="middle" fontSize="9.5" fill="#57534E">
              Constituida 10 nov 2022 · Operaciones desde 30 ene 2023
            </text>
          </svg>
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-2 leading-snug">
            Territorio piloto: {data.organizacion.territorio.join(' · ')}.
          </p>
        </div>
      </section>

      {/* Tarjetas KPI ancla */}
      <section aria-label="Cifras ancla del plan 2026-2028" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xl font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
            Cifras ancla verificables (2026–2028)
          </h3>
          <span className="text-xs text-[#57534E] dark:text-[#A8A29E]">
            {financingResult.isModified ? 'Valores reflejan la simulación inferior' : 'Valores base exactos de la hoja del Sistema de Procuración'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <div className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-4">
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Plan total 2026–2028</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#1A4D2E] dark:text-[#D9F2DF] mt-1">
              {formatMxn(financingResult.requeridoTotal)}
            </p>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">MXN requeridos (3 años)</p>
          </div>

          <div className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-4">
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Asignado / Confirmado</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#854D0E] dark:text-[#FDE047] mt-1">
              {financingResult.porcentajeTotal} %
            </p>
            <p className="text-xs font-mono tabular-nums text-[#44403C] dark:text-[#D6D3CD] mt-1">
              {formatMxn(financingResult.confirmadoTotal)} asignado
            </p>
          </div>

          <div className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-4">
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Brecha por cubrir</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#991B1B] dark:text-[#FCA5A5] mt-1">
              {formatMxn(financingResult.brechaTotal)}
            </p>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">Sin financiador en plan</p>
          </div>

          <div className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-4">
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Recibido a la fecha</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#991B1B] dark:text-[#FCA5A5] mt-1">
              $0
            </p>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">Ningún desembolso real</p>
          </div>

          <div className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-4">
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Territorio piloto</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#1A4D2E] dark:text-[#D9F2DF] mt-1">
              {data.cifrasAncla.municipiosCount}
            </p>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">Municipios del Istmo oriente</p>
          </div>

          <div className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-4">
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Universo apicultores</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[#6B4423] dark:text-[#E5B88B] mt-1">
              {data.cifrasAncla.apicultoresMin}–{data.cifrasAncla.apicultoresMax}
            </p>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">5,850–8,853 colmenas est.</p>
          </div>
        </div>
      </section>

      {/* Alertas críticas */}
      <section aria-label="Alertas críticas de lectura honesta" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.alertasCriticas.map((alerta) => (
          <div
            key={alerta.id}
            className={`p-4 rounded-xl border ${
              alerta.severidad === 'alta'
                ? 'bg-[#FDF6F6] border-[#E8C5C5] dark:bg-[#241515] dark:border-[#4C2424]'
                : 'bg-[#FEF9EC] border-[#EBDCAA] dark:bg-[#251F10] dark:border-[#4B3F1B]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert
                className={`w-4 h-4 mt-0.5 shrink-0 ${
                  alerta.severidad === 'alta'
                    ? 'text-[#991B1B] dark:text-[#FCA5A5]'
                    : 'text-[#854D0E] dark:text-[#FDE047]'
                }`}
              />
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  {alerta.titulo}
                </h4>
                <p className="text-xs text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                  {alerta.detalle}
                </p>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Semáforo de financiamiento por año + Gráfico */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                Semáforo de financiamiento por año (POA 1–3)
              </h3>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                Comparativa Requerido vs. Asignado / Confirmado vs. Brecha vs. Recibido ($0)
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportTableCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg hover:bg-[#F5F2EB] dark:hover:bg-[#232921] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV tabla</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                  <th className="py-2 pr-3 font-semibold">Periodo</th>
                  <th className="py-2 px-2 text-right font-semibold">Requerido</th>
                  <th className="py-2 px-2 text-right font-semibold">En plan</th>
                  <th className="py-2 px-2 text-right font-semibold">Brecha</th>
                  <th className="py-2 pl-2 font-semibold">Semáforo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                {financingResult.porAnio.map((row, idx) => {
                  const baseRow = data.resumenAnual[idx];
                  return (
                    <tr key={row.anio} className="hover:bg-[#FAF8F3] dark:hover:bg-[#1E231C]">
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">{row.anio}</div>
                        <div className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">{baseRow.clave}</div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                        {formatMxn(row.requerido)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                        {formatMxn(row.confirmado)}{' '}
                        <span className="text-[#57534E] dark:text-[#A8A29E]">({row.porcentaje}%)</span>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#991B1B] dark:text-[#FCA5A5]">
                        {formatMxn(row.brecha)}
                      </td>
                      <td className="py-2.5 pl-2">
                        <SemaphoreBadge
                          status={
                            financingResult.isModified
                              ? row.semaforo
                              : baseRow.semaforo
                          }
                          customLabel={
                            !financingResult.isModified
                              ? baseRow.semaforo === 'ambar'
                                ? 'Ámbar · 86.4 %'
                                : baseRow.semaforo === 'verde'
                                  ? 'Verde · 100 %'
                                  : 'Rojo · Parcial'
                              : undefined
                          }
                        />
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-[#F5F2EA] dark:bg-[#20261E] font-semibold">
                  <td className="py-2.5 pr-3">Total 2026–2028</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatMxn(financingResult.requeridoTotal)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatMxn(financingResult.confirmadoTotal)} ({financingResult.porcentajeTotal}%)
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#991B1B] dark:text-[#FCA5A5]">
                    {formatMxn(financingResult.brechaTotal)}
                  </td>
                  <td className="py-2.5 pl-2 font-mono text-[#991B1B] dark:text-[#FCA5A5]">
                    Recibido: $0
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="h-56 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD3" />
                <XAxis dataKey="anio" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                <Tooltip
                  formatter={(value) => formatMxn(Number(value ?? 0))}
                  contentStyle={{
                    fontSize: '12px',
                    borderRadius: '8px',
                    borderColor: '#D6CEBE',
                  }}
                />
                <Bar dataKey="Requerido" fill="#1A4D2E" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Asignado / Confirmado" fill="#D9A026" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Brecha" fill="#B91C1C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Cadena Problema -> Vacío -> Respuesta -> Impacto + Historial */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                Cadena lógica completa
              </h3>
              <EvidenceCitationButton fuenteIds={[21]} grado="B" fuentes={fuentes} />
            </div>
            <div className="space-y-2">
              {data.cadenaResumen.map((step, idx) => {
                const active = activeChainIdx === idx;
                return (
                  <button
                    key={step.paso}
                    type="button"
                    onClick={() => setActiveChainIdx(idx)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      active
                        ? 'bg-[#EBF4EE] border-[#1A4D2E] dark:bg-[#192A1E] dark:border-[#539E6E]'
                        : 'bg-[#FAF8F3] border-[#E5DFD3] dark:bg-[#1E231C] dark:border-[#2E352C] hover:bg-[#F3EFE6]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-[#6B4423] dark:text-[#E5B88B]">
                        {step.paso}
                      </span>
                      <span className="text-xs text-[#57534E] dark:text-[#A8A29E]">{step.etiqueta}</span>
                    </div>
                    <p className="text-xs text-[#292524] dark:text-[#E7E3DA] mt-1 leading-relaxed">
                      {step.descripcion}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                Presupuesto ejecutado (historial real)
              </h3>
              <span className="text-xs text-[#57534E] dark:text-[#A8A29E]">2023–2025</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {data.organizacion.historialEjecutado.map((h) => (
                <div
                  key={h.anio}
                  className="p-3 bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] rounded-lg"
                >
                  <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{h.anio}</p>
                  <p className="text-sm font-mono font-semibold tabular-nums mt-0.5">
                    {formatMxn(h.montoMxn)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* La historia en seis cifras + Responsables reales */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
          <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
            La historia en seis cifras
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.seisCifrasHistoria.map((item) => (
              <div
                key={item.etiqueta}
                className="p-4 bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] rounded-lg space-y-1.5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-mono font-semibold tabular-nums text-[#1A4D2E] dark:text-[#86EFAC]">
                    {item.valor}
                  </span>
                  <EvidenceCitationButton
                    fuenteIds={item.fuenteIds}
                    grado={item.grado}
                    fuentes={fuentes}
                  />
                </div>
                <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">{item.etiqueta}</p>
                <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] leading-relaxed">{item.detalle}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#6B4423] dark:text-[#E5B88B]" />
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                Responsables reales
              </h3>
            </div>
            <span className="text-xs text-[#57534E] dark:text-[#A8A29E]">Sin nombres ficticios</span>
          </div>
          <div className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
            {data.responsablesReales.map((resp, idx) => (
              <div key={`${resp.rol}-${idx}`} className="py-2 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">{resp.rol}</p>
                  <p className="text-[#57534E] dark:text-[#A8A29E]">{resp.nombre}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded border text-[11px] whitespace-nowrap ${
                    resp.estado === 'Asignado'
                      ? 'bg-[#E8F3EB] text-[#14532D] border-[#B7DBC2] dark:bg-[#162C1E] dark:text-[#86EFAC] dark:border-[#265134]'
                      : resp.estado === 'Por contratar'
                        ? 'bg-[#FEF7E0] text-[#854D0E] border-[#F3DC8D] dark:bg-[#2E250B] dark:text-[#FDE047] dark:border-[#5C4813]'
                        : 'bg-[#F3F1EC] text-[#57534E] border-[#DFD8CA] dark:bg-[#252923] dark:text-[#A8A29E] dark:border-[#373D35]'
                  }`}
                >
                  {resp.estado}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Motor de Prueba de Estrés: Financiamiento */}
      <StressPanelShell
        titulo="Financiamiento por fuente y escenarios"
        subtitulo="Simula % de confirmación por fuente (0–100 %), retira el posible doble conteo de $395,125 o prueba el escenario «Solo subvención MIP»."
        semaforo={financingResult.semaforoGlobal}
        esSimulado={financingResult.isModified}
        explicacion={financingResult.explicacion}
        formula={financingResult.formula}
        onReset={onResetFinancing}
        onExportCsv={handleExportScenarioCsv}
        onExportPdf={handleExportScenarioPdf}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-3 bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] rounded-lg space-y-2">
            <div className="flex justify-between text-xs">
              <label htmlFor="slider-whitley" className="font-medium">
                Whitley (Planeación 2028)
              </label>
              <span className="font-mono tabular-nums">{financingInput.whitleyPct} %</span>
            </div>
            <input
              id="slider-whitley"
              type="range"
              min={0}
              max={100}
              value={financingInput.whitleyPct}
              disabled={financingInput.soloMip}
              onChange={(e) =>
                onChangeFinancingInput({ ...financingInput, whitleyPct: Number(e.target.value) })
              }
              className="w-full accent-[#1A4D2E]"
            />
            <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">
              Base Año 1: $1,285,825 (convocatoria 2027 cerrada)
            </p>
          </div>

          <div className="p-3 bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] rounded-lg space-y-2">
            <div className="flex justify-between text-xs">
              <label htmlFor="slider-mip" className="font-medium">
                Subvención MIP (50 %)
              </label>
              <span className="font-mono tabular-nums">{financingInput.mipPct} %</span>
            </div>
            <input
              id="slider-mip"
              type="range"
              min={0}
              max={100}
              value={financingInput.mipPct}
              disabled={financingInput.soloMip}
              onChange={(e) =>
                onChangeFinancingInput({ ...financingInput, mipPct: Number(e.target.value) })
              }
              className="w-full accent-[#1A4D2E]"
            />
            <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">
              Base paquete MIP: $1,348,420 (18 meses)
            </p>
          </div>

          <div className="p-3 bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] rounded-lg space-y-2">
            <div className="flex justify-between text-xs">
              <label htmlFor="slider-rufford" className="font-medium">
                Rufford Foundation
              </label>
              <span className="font-mono tabular-nums">{financingInput.ruffordPct} %</span>
            </div>
            <input
              id="slider-rufford"
              type="range"
              min={0}
              max={100}
              value={financingInput.ruffordPct}
              disabled={financingInput.soloMip}
              onChange={(e) =>
                onChangeFinancingInput({ ...financingInput, ruffordPct: Number(e.target.value) })
              }
              className="w-full accent-[#6B4423]"
            />
            <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">
              Año 1: $35,828 · Paquete MIP: $145,125
            </p>
          </div>

          <div className="p-3 bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] rounded-lg space-y-2">
            <div className="flex justify-between text-xs">
              <label htmlFor="slider-eba" className="font-medium">
                Global EbA Fund
              </label>
              <span className="font-mono tabular-nums">{financingInput.globalEbaPct} %</span>
            </div>
            <input
              id="slider-eba"
              type="range"
              min={0}
              max={100}
              value={financingInput.globalEbaPct}
              disabled={financingInput.soloMip}
              onChange={(e) =>
                onChangeFinancingInput({ ...financingInput, globalEbaPct: Number(e.target.value) })
              }
              className="w-full accent-[#D9A026]"
            />
            <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">
              Año 1: $80,460 · MIP: $250,000 (no financia México)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-3">
          <button
            type="button"
            onClick={() =>
              onChangeFinancingInput({
                ...financingInput,
                quitarDobleConteo: !financingInput.quitarDobleConteo,
                soloMip: false,
              })
            }
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
              financingInput.quitarDobleConteo
                ? 'bg-[#991B1B] text-white border-[#991B1B]'
                : 'bg-white dark:bg-[#222720] border-[#D6CEBE] dark:border-[#384036] hover:bg-[#F1EDE3]'
            }`}
          >
            {financingInput.quitarDobleConteo
              ? 'Doble conteo $395,125 retirado ✓'
              : 'Quitar doble conteo $395,125'}
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeFinancingInput({
                ...financingInput,
                soloMip: !financingInput.soloMip,
                quitarDobleConteo: false,
              })
            }
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
              financingInput.soloMip
                ? 'bg-[#6B4423] text-white border-[#6B4423]'
                : 'bg-white dark:bg-[#222720] border-[#D6CEBE] dark:border-[#384036] hover:bg-[#F1EDE3]'
            }`}
          >
            {financingInput.soloMip
              ? 'Escenario activo: Solo subvención MIP ($1,348,420) ✓'
              : 'Probar escenario: Solo subvención MIP ($1,348,420)'}
          </button>

          <span className="inline-flex items-center gap-1.5 text-xs text-[#57534E] dark:text-[#A8A29E]">
            <Info className="w-3.5 h-3.5" />
            <span>
              Brecha simulada: <strong className="font-mono tabular-nums">{formatMxn(financingResult.brechaTotal)}</strong>
            </span>
          </span>
        </div>
      </StressPanelShell>
    </div>
  );
}


function DisponibilidadProyectada() {
  return (
    <section className="rounded-2xl border-2 border-[#2F5D3A] bg-[#F7F3E3] p-6 shadow-sm">
      <h2 className="text-xl font-bold text-[#2F5D3A]">Disponibilidad proyectada al inicio del proyecto</h2>
      <p className="mt-2 text-sm text-[#5B3A1A]">Habrá dinero al inicio del proyecto (proyección) — Proyectado / Asignado en plan. No es recibido real ni dinero en caja.</p>
      <p className="mt-1 text-xs text-[#5B3A1A]">Recibido real: $0 — lo asignado es proyección en plan, no desembolso en caja</p>
      <p className="mt-1 text-xs text-[#5B3A1A]">Proyección para planeación; desembolso real sujeto a convocatoria y convenio.</p>
      <div className="mt-4">
        <div className="flex h-6 w-full overflow-hidden rounded-full border border-[#2F5D3A]">
          <div className="bg-[#2F5D3A] text-white text-xs flex items-center justify-center" style={{width: '88.9%'}}>88.9% Asignado / Confirmado</div>
          <div className="bg-[#E8B84B] text-[#5B3A1A] text-xs flex items-center justify-center" style={{width: '11.1%'}}>11.1%</div>
        </div>
        <p className="mt-1 text-xs text-[#5B3A1A]">88.9% asegurado vs 11.1% por buyer personas — Por obtener vía donantes buyer persona (A, B y C)</p>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="bg-[#2F5D3A] text-white"><th className="p-2">Año</th><th className="p-2">Requerido</th><th className="p-2">Asignado / Confirmado</th><th className="p-2">Brecha</th></tr></thead>
          <tbody>
            <tr className="border-b border-[#D6CEBE]"><td className="p-2">Año 1</td><td className="p-2">$1,623,688</td><td className="p-2">$1,402,113 (86.4%)</td><td className="p-2">$221,575</td></tr>
            <tr className="border-b border-[#D6CEBE]"><td className="p-2">Año 2</td><td className="p-2">$1,344,391</td><td className="p-2">cubierto</td><td className="p-2">$0</td></tr>
            <tr className="border-b border-[#D6CEBE]"><td className="p-2">Año 3</td><td className="p-2">$571,865</td><td className="p-2">$399,154 asignado</td><td className="p-2">$172,711</td></tr>
            <tr className="font-bold"><td className="p-2">Total</td><td className="p-2">$3,539,944</td><td className="p-2">$3,145,658 (88.9%)</td><td className="p-2">$394,286</td></tr>
          </tbody>
        </table>
      </div>
      <div className="mt-4 grid gap-2 text-sm text-[#2F5D3A]">
        <div className="rounded-lg bg-white p-3 border border-[#D6CEBE]">CFH: nota cierra 22 dic 2026, invitación 15 ene 2027, propuesta completa 15 feb 2027 — Proyectado / Asignado en plan</div>
        <div className="rounded-lg bg-white p-3 border border-[#D6CEBE]">Whitley: próximo ciclo 2028 (convocatoria 2027 cerró 30 oct 2026) — asignación de planeación ciclo 2028</div>
        <div className="rounded-lg bg-white p-3 border border-[#D6CEBE]">EOCA: próxima ronda marzo 2027 — Según calendario de convocatoria</div>
        <div className="rounded-lg bg-white p-3 border border-[#D6CEBE]">Monarch Depot: cierra 31 ene 2027 — Según calendario de convocatoria</div>
        <div className="rounded-lg bg-white p-3 border border-[#D6CEBE]">Amanda Rimoch: cierra 19 mar 2027 — Según calendario de convocatoria</div>
        <div className="rounded-lg bg-white p-3 border border-[#D6CEBE]">Otros financiadores: Según calendario de convocatoria</div>
      </div>
      <p className="mt-4 text-xs text-[#5B3A1A]">Responsables: Carlos López Montero y Steffi Guadalupe Morales Castro. Por contratar / Por definir sin inventar.</p>
    </section>
  );
}
