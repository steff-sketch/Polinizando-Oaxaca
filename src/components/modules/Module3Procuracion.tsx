import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CalendarClock,
  Download,
  Filter,
  Search,
  Sparkles,
} from 'lucide-react';
import type { M3ProcuracionData, OverviewData, SourceCitation } from '../../types/dashboard';
import {
  exportToCsv,
  formatMxn,
  type PrintableReportData,
} from '../../utils/exportUtils';
import {
  calculateCalendarStress,
  calculateFunnelStress,
  type FunnelStressInput,
} from '../../utils/stressEngine';
import {
  EvidenceCitationButton,
  SemaphoreBadge,
  StressPanelShell,
} from '../ui/SharedUI';

type M3SubTab = 'm3_1' | 'm3_2' | 'm3_3_4' | 'm3_5';

interface Module3Props {
  data: M3ProcuracionData;
  overviewData: OverviewData;
  fuentes: SourceCitation[];
  retrasoSemanas: number;
  onChangeRetrasoSemanas: (w: number) => void;
  onResetCalendar: () => void;
  funnelInput: FunnelStressInput;
  onChangeFunnelInput: (next: FunnelStressInput) => void;
  onResetFunnel: () => void;
  onPrintReport: (report: PrintableReportData) => void;
}

export default function Module3Procuracion({
  data,
  overviewData,
  fuentes,
  retrasoSemanas,
  onChangeRetrasoSemanas,
  onResetCalendar,
  funnelInput,
  onChangeFunnelInput,
  onResetFunnel,
  onPrintReport,
}: Module3Props) {
  const [subTab, setSubTab] = useState<M3SubTab>('m3_1');
  const [personaFilter, setPersonaFilter] = useState<'TODAS' | 'A' | 'B' | 'C'>('TODAS');
  const [sheetBlockFilter, setSheetBlockFilter] = useState<string>('TODOS');
  const [sheetSearch, setSheetSearch] = useState('');
  const [crmSearch, setCrmSearch] = useState('');

  const calendarStress = useMemo(
    () => calculateCalendarStress(retrasoSemanas),
    [retrasoSemanas]
  );

  const funnelStress = useMemo(
    () => calculateFunnelStress(funnelInput),
    [funnelInput]
  );

  const filteredPersonas = useMemo(() => {
    if (personaFilter === 'TODAS') return data.buyerPersonas.arquetipos;
    return data.buyerPersonas.arquetipos.filter((p) => p.id === personaFilter);
  }, [data.buyerPersonas.arquetipos, personaFilter]);

  const filteredTabs = useMemo(() => {
    const q = sheetSearch.trim().toLowerCase();
    return data.sistemaProcuracion.pestaniasCatalogo.filter((p) => {
      const matchBlock = sheetBlockFilter === 'TODOS' || p.bloque === sheetBlockFilter;
      const matchQ =
        !q ||
        p.nombre.toLowerCase().includes(q) ||
        p.proposito.toLowerCase().includes(q) ||
        p.registrosClave.toLowerCase().includes(q);
      return matchBlock && matchQ;
    });
  }, [data.sistemaProcuracion.pestaniasCatalogo, sheetBlockFilter, sheetSearch]);

  const filteredCrm = useMemo(() => {
    const q = crmSearch.trim().toLowerCase();
    if (!q) return data.sistemaProcuracion.crmFinanciadores;
    return data.sistemaProcuracion.crmFinanciadores.filter(
      (f) =>
        f.nombre.toLowerCase().includes(q) ||
        f.id.toLowerCase().includes(q) ||
        f.estadoPipeline.toLowerCase().includes(q)
    );
  }, [data.sistemaProcuracion.crmFinanciadores, crmSearch]);

  const mipChartData = data.proyectoMip.desglosePresupuesto.map((item) => ({
    categoria: item.categoria.split(' (')[0].replace(' · ', ' '),
    monto: item.montoMxn,
    porcentaje: item.porcentaje,
  }));

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#6B4423] dark:text-[#E5B88B] font-medium">
              Módulo 3 · Procuración de fondos, de principio a fin (págs. 36–55 del PDF)
            </p>
            <h2 className="text-2xl font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
              Calendario del donante, Proyecto MIP, Buyer Personas y Sistema (24 pestañas)
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <SemaphoreBadge status="rojo" customLabel="Recibido real: $0" />
            <EvidenceCitationButton fuenteIds={[20, 21]} grado="A" fuentes={fuentes} />
          </div>
        </div>

        <nav aria-label="Subsecciones de Procuración" className="flex flex-wrap gap-1.5 pt-2 border-t border-[#ECE7DD] dark:border-[#2B3129]">
          {[
            { id: 'm3_1', label: 'M3.1 Calendario y retrasos' },
            { id: 'm3_2', label: 'M3.2 Proyecto MIP (USAID)' },
            { id: 'm3_3_4', label: 'M3.3–3.4 Personas y embudo (Hipótesis)' },
            { id: 'm3_5', label: 'M3.5 Sistema de procuración (24 pestañas)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as M3SubTab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                subTab === tab.id
                  ? 'bg-[#1A4D2E] text-white'
                  : 'bg-[#F5F2EA] dark:bg-[#222720] text-[#44403C] dark:text-[#D6D3CD] hover:bg-[#EAE5D9]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* M3.1 CALENDARIO DEL DONANTE */}
      {subTab === 'm3_1' && (
        <div className="space-y-6">
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-[#1A4D2E] dark:text-[#86EFAC]" />
                <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                  M3.1 Ventanas de convocatorias y reloj del territorio
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportToCsv(
                    'M3_1_ventanas_convocatorias.csv',
                    ['Financiador / Hito', 'Fecha límite', 'Urgencia', 'Estado al 3 dic 2026'],
                    data.calendario.ventanasConvocatorias.map((v) => [
                      v.financiadorHito,
                      v.fechaLimite,
                      v.urgencia,
                      v.estadoAl3Dic2026,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV ventanas</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                    <th className="py-2 pr-2 font-semibold">Financiador / Hito</th>
                    <th className="py-2 px-2 font-semibold">Fecha límite</th>
                    <th className="py-2 px-2 font-semibold">Estado al 3 dic 2026</th>
                    <th className="py-2 pl-2 font-semibold">Alerta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                  {data.calendario.ventanasConvocatorias.map((v) => (
                    <tr key={v.id}>
                      <td className="py-2.5 pr-2 font-semibold">{v.financiadorHito}</td>
                      <td className="py-2.5 px-2 font-mono whitespace-nowrap">{v.fechaLimite}</td>
                      <td className="py-2.5 px-2 max-w-xl leading-relaxed">{v.estadoAl3Dic2026}</td>
                      <td className="py-2.5 pl-2">
                        <SemaphoreBadge
                          status={
                            v.urgencia === 'inmediata'
                              ? 'rojo'
                              : v.urgencia === 'proxima'
                                ? 'ambar'
                                : 'verde'
                          }
                          customLabel={
                            v.urgencia === 'inmediata'
                              ? 'Inmediata (dic 2026)'
                              : v.urgencia === 'proxima'
                                ? 'Próxima (2027)'
                                : v.urgencia === 'ciclo_2028'
                                  ? 'Planeación 2028'
                                  : 'Por ciclo (requiere SAT)'
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Campaña de floración 1-14 dic */}
            <div className="p-4 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-3">
              <h4 className="text-sm font-semibold text-[#6B4423] dark:text-[#E5B88B]">
                Campaña de floración: {data.calendario.campanaFloracion.periodo}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {data.calendario.campanaFloracion.piezas.map((p) => (
                  <div key={p.pieza} className="p-3 rounded bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] text-xs">
                    <p className="font-mono font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">
                      {p.pieza} · {p.fecha}
                    </p>
                    <p className="mt-1">{p.titulo}</p>
                  </div>
                ))}
              </div>
              <div className="pt-2">
                <p className="text-xs font-semibold mb-1.5">Las 4 decisiones que desbloquean diciembre:</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  {data.calendario.campanaFloracion.cuatroDecisionesBloquean.map((d) => (
                    <div key={d.numero} className="p-2.5 rounded bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C]">
                      <span className="font-semibold">{d.numero}. {d.decision}</span>{' '}
                      <span className="text-[#57534E] dark:text-[#A8A29E]">({d.porQueBloquea})</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Prueba de estrés Calendario */}
          <StressPanelShell
            titulo="Simulador de retrasos en calendario de convocatorias (M3.1)"
            subtitulo="Simula un atraso de N semanas en la toma de decisiones internas y observa qué ventanas vencen o entran en riesgo crítico."
            semaforo={calendarStress.semaforo}
            esSimulado={calendarStress.isModified}
            explicacion={calendarStress.explicacion}
            formula={calendarStress.formula}
            onReset={onResetCalendar}
            onExportCsv={() =>
              exportToCsv(
                'M3_1_estres_calendario_retrasos.csv',
                ['Hito / Convocatoria', 'Holgura base (sem)', 'Retraso simulado (sem)', 'Holgura restante (sem)', 'Estado'],
                calendarStress.resultados.map((r) => [
                  r.nombre,
                  r.holguraSemanas,
                  calendarStress.retrasoSemanas,
                  r.remanenteSemanas,
                  r.estado,
                ])
              )
            }
            onExportPdf={() =>
              onPrintReport({
                titulo: 'Prueba de Estrés · Retrasos en Calendario del Donante (M3.1)',
                modulo: 'M3. Procuración Integral',
                fecha: overviewData.corteInformacion,
                esSimulado: calendarStress.isModified,
                semaforo: calendarStress.semaforo,
                resumen: calendarStress.explicacion,
                formula: calendarStress.formula,
                metricas: [
                  { etiqueta: 'Retraso simulado', valor: `${calendarStress.retrasoSemanas} semanas` },
                  { etiqueta: 'Entregables vencidos', valor: `${calendarStress.vencidos}` },
                ],
                tabla: {
                  encabezados: ['Entregable', 'Holgura restante (sem)', 'Estado'],
                  filas: calendarStress.resultados.map((r) => [
                    r.nombre,
                    `${r.remanenteSemanas}`,
                    r.estado,
                  ]),
                },
              })
            }
          >
            <div className="space-y-4">
              <div className="max-w-md p-3 bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] rounded-lg space-y-2">
                <div className="flex justify-between text-xs">
                  <label htmlFor="slider-retraso" className="font-medium">
                    Retraso simulado en ruta crítica (semanas)
                  </label>
                  <span className="font-mono tabular-nums">{retrasoSemanas} sem</span>
                </div>
                <input
                  id="slider-retraso"
                  type="range"
                  min={0}
                  max={16}
                  value={retrasoSemanas}
                  onChange={(e) => onChangeRetrasoSemanas(Number(e.target.value))}
                  className="w-full accent-[#991B1B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {calendarStress.resultados.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-lg bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] space-y-1.5"
                  >
                    <p className="text-xs font-semibold leading-snug">{item.nombre}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono tabular-nums text-[#57534E] dark:text-[#A8A29E]">
                        Holgura: {item.remanenteSemanas} sem
                      </span>
                      <SemaphoreBadge
                        status={item.estado}
                        customLabel={
                          item.estado === 'se_rompe'
                            ? 'Ventana vencida'
                            : item.estado === 'se_adapta'
                              ? 'Riesgo crítico'
                              : 'A tiempo'
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </StressPanelShell>
        </div>
      )}

      {/* M3.2 PROYECTO MIP */}
      {subTab === 'm3_2' && (
        <div className="space-y-6">
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                  M3.2 Proyecto MIP en Mango (estilo USAID / FHI 360)
                </h3>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  {data.proyectoMip.formato} · Firmado el {data.proyectoMip.fechaFirma} · {data.proyectoMip.marcoCumplimiento}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportToCsv(
                    'M3_2_presupuesto_MIP.csv',
                    ['Categoría', 'Monto otorgado (MXN)', '%'],
                    data.proyectoMip.desglosePresupuesto.map((d) => [d.categoria, d.montoMxn, `${d.porcentaje}%`])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV presupuesto MIP</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-3.5 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C]">
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Otorgado en plan (18 meses)</p>
                <p className="text-xl font-mono font-semibold tabular-nums text-[#1A4D2E] dark:text-[#86EFAC]">
                  {formatMxn(data.proyectoMip.otorgadoMxn)}
                </p>
                <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                  Solicitado original: {formatMxn(data.proyectoMip.solicitadoMxn)}
                </p>
              </div>
              {data.proyectoMip.fuentesPaquete.map((f) => (
                <div key={f.fuente} className="p-3.5 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C]">
                  <p className="text-xs font-semibold">{f.fuente}</p>
                  <p className="text-lg font-mono font-semibold tabular-nums mt-0.5">{formatMxn(f.montoMxn)}</p>
                  <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] mt-1">{f.nota}</p>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-lg bg-[#FEF7E0] border border-[#F3DC8D] dark:bg-[#2E250B] dark:border-[#5C4813] text-xs space-y-1">
              <p className="font-semibold text-[#713F12] dark:text-[#FEF08A]">Lectura honesta de las fuentes y doble conteo ($395,125)</p>
              <p>{data.proyectoMip.lecturaHonestaFuentes}</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mipChartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD3" />
                    <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                    <YAxis dataKey="categoria" type="category" width={160} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(val) => formatMxn(Number(val ?? 0))} />
                    <Bar dataKey="monto" fill="#1A4D2E" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="lg:col-span-6 space-y-3">
                <h4 className="text-sm font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">
                  El ajuste fue de alcance (no de precios unitarios)
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C]">
                        <th className="py-1.5 pr-2 font-semibold">Meta del formato</th>
                        <th className="py-1.5 px-2 font-semibold">Original</th>
                        <th className="py-1.5 pl-2 font-semibold">Ajustada (financiada)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                      {data.proyectoMip.ajusteAlcance.map((row) => (
                        <tr key={row.meta}>
                          <td className="py-1.5 pr-2">{row.meta}</td>
                          <td className="py-1.5 px-2 font-mono">{row.original}</td>
                          <td className="py-1.5 pl-2 font-mono font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">
                            {row.ajustada}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="p-3 rounded-lg bg-[#FDF6F6] border border-[#E8C5C5] dark:bg-[#241515] dark:border-[#4C2424] text-xs space-y-1">
                  <p className="font-semibold text-[#991B1B] dark:text-[#FCA5A5]">Banderas del formato detectadas:</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {data.proyectoMip.banderasDetectadas.map((b) => <li key={b}>{b}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* M3.3 - M3.4 BUYER PERSONAS Y RUTA DEL DONANTE */}
      {subTab === 'm3_3_4' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-[#FEF7E0] border border-[#F3DC8D] dark:bg-[#2E250B] dark:border-[#5C4813] flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#854D0E] dark:text-[#FDE047] shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-semibold text-[#713F12] dark:text-[#FEF08A]">
                {data.buyerPersonas.notaHipotesis}
              </p>
              <p className="text-[#854D0E] dark:text-[#FDE047]">{data.rutaDonante.notaLimite}</p>
            </div>
          </div>

          {/* Buyer Personas */}
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                M3.3 Buyer personas de donantes individuales (arquetipos hipotéticos)
              </h3>
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-stone-500" />
                {(['TODAS', 'A', 'B', 'C'] as const).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPersonaFilter(id)}
                    className={`px-2.5 py-1 text-xs rounded border ${
                      personaFilter === id
                        ? 'bg-[#1A4D2E] text-white border-[#1A4D2E]'
                        : 'bg-[#FAF8F3] dark:bg-[#222720] border-[#D6CEBE] dark:border-[#384036]'
                    }`}
                  >
                    {id === 'TODAS' ? 'Todas' : `Persona ${id}`}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {filteredPersonas.map((p) => (
                <article
                  key={p.id}
                  className="p-4 rounded-xl bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-3"
                >
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#6B4423] dark:text-[#E5B88B]">
                      Persona {p.id} · Hipótesis orientativa
                    </p>
                    <h4 className="text-base font-semibold text-[#1A4D2E] dark:text-[#D9F2DF] mt-0.5">
                      {p.nombre}
                    </h4>
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{p.subtitulo}</p>
                  </div>

                  <blockquote className="text-xs italic p-2.5 rounded bg-white dark:bg-[#151813] border border-[#E5DFD3] dark:border-[#2E352C]">
                    {p.frase}
                  </blockquote>

                  <dl className="text-xs space-y-1">
                    <div><dt className="inline font-semibold">Dona por:</dt> <dd className="inline">{p.donaPor}</dd></div>
                    <div><dt className="inline font-semibold">Prueba:</dt> <dd className="inline">{p.pruebaExige}</dd></div>
                    <div><dt className="inline font-semibold">Canal:</dt> <dd className="inline">{p.canal}</dd></div>
                    <div><dt className="inline font-semibold">Monto-tipo:</dt> <dd className="inline font-mono">{p.montoTipoTexto}</dd></div>
                    <div><dt className="inline font-semibold">Objeción:</dt> <dd className="inline">{p.objecionTipica}</dd></div>
                  </dl>
                </article>
              ))}
            </div>
          </section>

          {/* Ruta del donante */}
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
            <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
              M3.4 Ruta del donante en 5 etapas y momentos no negociables
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {data.rutaDonante.etapas.map((et) => (
                <div key={et.numero} className="p-3 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-1.5 text-xs">
                  <p className="font-mono font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">
                    {et.numero}. {et.etapa}
                  </p>
                  <p className="italic text-[#57534E] dark:text-[#A8A29E]">{et.quePiensa}</p>
                  <p><strong>Métrica:</strong> {et.metricaGestion}</p>
                  <p className="text-[#991B1B] dark:text-[#FCA5A5]"><strong>Riesgo:</strong> {et.riesgoAbandono}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs pt-2">
              {data.rutaDonante.momentosNoNegociables.map((m) => (
                <div key={m.momento} className="p-2.5 rounded border border-[#D6CEBE] dark:border-[#343B32] bg-white dark:bg-[#151813]">
                  <p className="font-semibold text-[#6B4423] dark:text-[#E5B88B]">{m.momento} · {m.plazo}</p>
                  <p className="text-[11px] mt-1">{m.queOcurre}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Prueba de estrés Embudo y Personas */}
          <StressPanelShell
            titulo="Embudo de conversión y Buyer Personas (HIPÓTESIS — no es dato medido)"
            subtitulo="Simula tasas de conversión por etapa y número de donantes por arquetipo para estimar un escenario hipotético frente a la brecha de $394,286."
            semaforo={funnelStress.semaforo}
            esSimulado={funnelStress.isModified}
            explicacion={funnelStress.explicacion}
            formula={funnelStress.formula}
            onReset={onResetFunnel}
            onExportCsv={() =>
              exportToCsv(
                'M3_3_4_hipotesis_embudo_personas.csv',
                ['Etapa / Concepto', 'Cantidad o Ingreso Hipotético', 'Etiqueta'],
                [
                  ...funnelStress.embudo.map((e) => [e.etapa, e.cantidad, 'HIPÓTESIS']),
                  ['Ingreso proyectado hipotético (MXN)', funnelStress.ingresoProyectadoHipotesis, 'HIPÓTESIS — NO MEDIDO'],
                  ['Cobertura de brecha ($394,286)', `${funnelStress.coberturaBrechaPct}%`, 'HIPÓTESIS'],
                ]
              )
            }
            onExportPdf={() =>
              onPrintReport({
                titulo: 'Simulación Hipotética · Ruta del Donante y Buyer Personas (M3.3–3.4)',
                modulo: 'M3. Procuración Integral',
                fecha: overviewData.corteInformacion,
                esSimulado: true,
                semaforo: funnelStress.semaforo,
                resumen: funnelStress.explicacion,
                formula: funnelStress.formula,
                metricas: [
                  { etiqueta: 'Ingreso proyectado (HIPÓTESIS)', valor: formatMxn(funnelStress.ingresoProyectadoHipotesis) },
                  { etiqueta: 'Cobertura de brecha $394,286', valor: `${funnelStress.coberturaBrechaPct}%` },
                  { etiqueta: 'Recibido real medido', valor: '$0 MXN' },
                ],
              })
            }
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] rounded-lg space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="s-conv1">Convencimiento (1ª donación)</label>
                    <span className="font-mono">{funnelInput.convPrimeraDonacionPct}%</span>
                  </div>
                  <input
                    id="s-conv1"
                    type="range"
                    min={1}
                    max={50}
                    value={funnelInput.convPrimeraDonacionPct}
                    onChange={(e) => onChangeFunnelInput({ ...funnelInput, convPrimeraDonacionPct: Number(e.target.value) })}
                    className="w-full accent-[#1A4D2E]"
                  />
                </div>
                <div className="p-3 bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] rounded-lg space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="s-ret">Retención (2ª donación)</label>
                    <span className="font-mono">{funnelInput.retencionSegundaPct}%</span>
                  </div>
                  <input
                    id="s-ret"
                    type="range"
                    min={5}
                    max={80}
                    value={funnelInput.retencionSegundaPct}
                    onChange={(e) => onChangeFunnelInput({ ...funnelInput, retencionSegundaPct: Number(e.target.value) })}
                    className="w-full accent-[#1A4D2E]"
                  />
                </div>
                <div className="p-3 bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] rounded-lg space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="s-pa">Donantes Persona A ($5,000)</label>
                    <span className="font-mono">{funnelInput.donantesA}</span>
                  </div>
                  <input
                    id="s-pa"
                    type="range"
                    min={0}
                    max={30}
                    value={funnelInput.donantesA}
                    onChange={(e) => onChangeFunnelInput({ ...funnelInput, donantesA: Number(e.target.value) })}
                    className="w-full accent-[#6B4423]"
                  />
                </div>
                <div className="p-3 bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] rounded-lg space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="s-pb">Donantes Persona B ($250/mes)</label>
                    <span className="font-mono">{funnelInput.donantesB}</span>
                  </div>
                  <input
                    id="s-pb"
                    type="range"
                    min={0}
                    max={120}
                    value={funnelInput.donantesB}
                    onChange={(e) => onChangeFunnelInput({ ...funnelInput, donantesB: Number(e.target.value) })}
                    className="w-full accent-[#D9A026]"
                  />
                </div>
              </div>

              <div className="lg:col-span-5 p-4 bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#6B4423] dark:text-[#E5B88B]">
                    HIPÓTESIS — NO ES DATO MEDIDO
                  </span>
                  <Sparkles className="w-4 h-4 text-[#D9A026]" />
                </div>
                <p className="text-2xl font-mono font-semibold tabular-nums text-[#1A4D2E] dark:text-[#86EFAC]">
                  {formatMxn(funnelStress.ingresoProyectadoHipotesis)}
                </p>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  Equivale a <strong>{funnelStress.coberturaBrechaPct} %</strong> de la brecha de $394,286 MXN.
                </p>
                <div className="h-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={funnelStress.embudo} layout="vertical" margin={{ left: 10, right: 15 }}>
                      <XAxis type="number" hide />
                      <YAxis dataKey="etapa" type="category" width={135} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="cantidad" fill="#1A4D2E" radius={[0, 4, 4, 0]}>
                        {funnelStress.embudo.map((_, i) => (
                          <Cell key={i} fill={i === 0 ? '#1A4D2E' : i < 3 ? '#6B4423' : '#D9A026'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </StressPanelShell>
        </div>
      )}

      {/* M3.5 SISTEMA DE PROCURACIÓN */}
      {subTab === 'm3_5' && (
        <div className="space-y-6">
          {/* Tres vías y resumen */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.sistemaProcuracion.tresViasRecaudacion.map((via) => (
              <div key={via.via} className="p-4 rounded-xl bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] space-y-1.5">
                <p className="text-xs font-mono font-semibold text-[#6B4423] dark:text-[#E5B88B]">
                  {via.via} · {via.titulo}
                </p>
                <p className="text-sm font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                  {via.valorReferenciaHipotesis}
                </p>
                <p className="text-xs text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">{via.detalle}</p>
              </div>
            ))}
          </section>

          {/* Catálogo de pestañas del Sistema */}
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                  M3.5 Réplica visual del Sistema de Procuración (24 pestañas)
                </h3>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  {data.sistemaProcuracion.notaConfidencialidad}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-stone-400" />
                  <input
                    type="text"
                    value={sheetSearch}
                    onChange={(e) => setSheetSearch(e.target.value)}
                    placeholder="Buscar pestaña..."
                    className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-[#FAF8F3] dark:bg-[#1E231C]"
                  />
                </div>
                <select
                  value={sheetBlockFilter}
                  onChange={(e) => setSheetBlockFilter(e.target.value)}
                  aria-label="Filtrar bloque de pestaña"
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-[#FAF8F3] dark:bg-[#1E231C]"
                >
                  <option value="TODOS">Todos los bloques</option>
                  <option value="Configurar">Configurar</option>
                  <option value="Planear">Planear</option>
                  <option value="Financiar">Financiar</option>
                  <option value="Ejecutar">Ejecutar</option>
                  <option value="Medir">Medir</option>
                  <option value="Relacionar">Relacionar</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    exportToCsv(
                      'M3_5_catalogo_24_pestanias.csv',
                      ['Pestaña', 'Bloque', 'Propósito', 'Registros clave'],
                      filteredTabs.map((t) => [t.nombre, t.bloque, t.proposito, t.registrosClave])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV pestañas</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-white dark:bg-[#181C16]">
                  <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                    <th className="py-2 pr-2 font-semibold">Pestaña</th>
                    <th className="py-2 px-2 font-semibold">Bloque</th>
                    <th className="py-2 px-2 font-semibold">Propósito</th>
                    <th className="py-2 pl-2 font-semibold">Estado / Cifras en hoja</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                  {filteredTabs.map((tab) => (
                    <tr key={tab.id}>
                      <td className="py-2 pr-2 font-mono font-semibold text-[#1A4D2E] dark:text-[#86EFAC] whitespace-nowrap">
                        {tab.nombre}
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap">{tab.bloque}</td>
                      <td className="py-2 px-2">{tab.proposito}</td>
                      <td className="py-2 pl-2 text-[#57534E] dark:text-[#A8A29E]">{tab.registrosClave}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* CRM Financiadores publicados */}
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                  Hoja 08 · CRM de financiadores (publicados en el informe; total en libro: 30 FIN-01…FIN-30)
                </h3>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  Contactos y montos no publicados en el PDF quedan en blanco para no inventar datos.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={crmSearch}
                  onChange={(e) => setCrmSearch(e.target.value)}
                  placeholder="Filtrar CRM..."
                  className="px-3 py-1.5 text-xs rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-[#FAF8F3] dark:bg-[#1E231C]"
                />
                <button
                  type="button"
                  onClick={() =>
                    exportToCsv(
                      'M3_5_CRM_financiadores.csv',
                      ['ID', 'Financiador', 'Tipo', 'Estado en pipeline', 'Ventana', 'Monto referencia', 'Requisito clave', 'Contacto publicado'],
                      filteredCrm.map((c) => [
                        c.id,
                        c.nombre,
                        c.tipo,
                        c.estadoPipeline,
                        c.ventana,
                        c.montoReferencia,
                        c.requisitoClave,
                        c.contactoPublicado,
                      ])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV CRM</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                    <th className="py-2 pr-2 font-semibold">ID</th>
                    <th className="py-2 px-2 font-semibold">Financiador</th>
                    <th className="py-2 px-2 font-semibold">Estado</th>
                    <th className="py-2 px-2 font-semibold">Ventana</th>
                    <th className="py-2 px-2 font-semibold">Monto ref.</th>
                    <th className="py-2 px-2 font-semibold">Requisito / Alerta</th>
                    <th className="py-2 pl-2 font-semibold">Contacto publicado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                  {filteredCrm.map((f) => (
                    <tr key={f.id}>
                      <td className="py-2 pr-2 font-mono font-semibold whitespace-nowrap">{f.id}</td>
                      <td className="py-2 px-2 font-medium">{f.nombre}</td>
                      <td className="py-2 px-2">{f.estadoPipeline}</td>
                      <td className="py-2 px-2 whitespace-nowrap">{f.ventana || '—'}</td>
                      <td className="py-2 px-2 font-mono">{f.montoReferencia || ''}</td>
                      <td className="py-2 px-2">{f.requisitoClave}</td>
                      <td className="py-2 pl-2 font-mono">{f.contactoPublicado || ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
