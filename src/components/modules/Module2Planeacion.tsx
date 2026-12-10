import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Download, ShieldCheck } from 'lucide-react';
import type { M2PlaneacionData, OverviewData, SourceCitation } from '../../types/dashboard';
import {
  exportToCsv,
  formatMxn,
  formatMxnDecimals,
  type PrintableReportData,
} from '../../utils/exportUtils';
import {
  calculatePoaStress,
  type PoaStressInput,
} from '../../utils/stressEngine';
import {
  EvidenceCitationButton,
  SemaphoreBadge,
  StressPanelShell,
} from '../ui/SharedUI';

type M2SubTab = 'm2_1_2' | 'm2_3_6' | 'm2_7' | 'm2_8';

interface Module2Props {
  data: M2PlaneacionData;
  overviewData: OverviewData;
  fuentes: SourceCitation[];
  poaInput: PoaStressInput;
  onChangePoaInput: (next: PoaStressInput) => void;
  onResetPoa: () => void;
  onPrintReport: (report: PrintableReportData) => void;
}

export default function Module2Planeacion({
  data,
  overviewData,
  fuentes,
  poaInput,
  onChangePoaInput,
  onResetPoa,
  onPrintReport,
}: Module2Props) {
  const [subTab, setSubTab] = useState<M2SubTab>('m2_7');
  const [selectedValueIdx, setSelectedValueIdx] = useState<number>(0);
  const [poaYearTab, setPoaYearTab] = useState<'comparador' | 'anio1' | 'anio2' | 'anio3'>('comparador');

  const poaStress = useMemo(() => calculatePoaStress(poaInput), [poaInput]);

  const poaComparatorChart = [
    {
      anio: 'Año 1',
      Requerido: data.poa.anio1.total,
      'Confirmado en plan': data.poa.anio1.confirmadoPlan,
      Brecha: data.poa.anio1.brecha,
      'Disponible tras recorte': poaStress.anios[0].disponible,
    },
    {
      anio: 'Año 2',
      Requerido: data.poa.anio2.total,
      'Confirmado en plan': data.poa.anio2.confirmadoPlan,
      Brecha: data.poa.anio2.brecha,
      'Disponible tras recorte': poaStress.anios[1].disponible,
    },
    {
      anio: 'Año 3',
      Requerido: data.poa.anio3.total,
      'Confirmado en plan': data.poa.anio3.confirmadoPlan,
      Brecha: data.poa.anio3.brecha,
      'Disponible tras recorte': poaStress.anios[2].disponible,
    },
  ];

  const matrixChart = data.arbolSoluciones.matrizPriorizacion.map((m) => ({
    accion: m.accion,
    Impacto: m.impactoScore,
    Esfuerzo: m.esfuerzoScore,
  }));

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#6B4423] dark:text-[#E5B88B] font-medium">
              Módulo 2 · Planeación estratégica, operativa y gobernanza (págs. 18–35 del PDF)
            </p>
            <h2 className="text-2xl font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
              Árbol de soluciones, objetivos OE-01…OE-06, POA 1–3 y gobernanza
            </h2>
          </div>
          <EvidenceCitationButton fuenteIds={[20, 21]} grado="B" fuentes={fuentes} />
        </div>

        <nav aria-label="Subsecciones de Planeación" className="flex flex-wrap gap-1.5 pt-2 border-t border-[#ECE7DD] dark:border-[#2B3129]">
          {[
            { id: 'm2_1_2', label: 'M2.1–2.2 Soluciones e Identidad' },
            { id: 'm2_3_6', label: 'M2.3–2.6 Estrategia e Iniciativas' },
            { id: 'm2_7', label: 'M2.7 POA Años 1–3 y Estrés' },
            { id: 'm2_8', label: 'M2.8 Gobernanza y RACI' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as M2SubTab)}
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

      {/* M2.1 - M2.2 */}
      {subTab === 'm2_1_2' && (
        <div className="space-y-6">
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-5">
            <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
              M2.1 Árbol de soluciones y priorización en 5 pasos
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-[#1A4D2E] text-white space-y-1">
                <p className="text-xs text-[#BBF7D0]">Impacto a largo plazo</p>
                <p className="text-sm font-medium leading-relaxed">{data.arbolSoluciones.impactoLargoPlazo}</p>
              </div>
              <div className="p-4 rounded-lg bg-[#FEF9EC] border border-[#F3DC8D] dark:bg-[#2E250B] dark:border-[#5C4813] space-y-1">
                <p className="text-xs font-semibold text-[#854D0E] dark:text-[#FDE047]">Objetivo central</p>
                <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                  {data.arbolSoluciones.objetivoCentral}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {data.arbolSoluciones.transformaciones.map((t) => (
                <div
                  key={t.numero}
                  className="p-4 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-1.5"
                >
                  <p className="text-xs font-mono font-semibold text-[#6B4423] dark:text-[#E5B88B]">
                    {t.numero}. {t.titulo}
                  </p>
                  <p className="text-xs leading-relaxed">{t.detalle}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
              <div className="lg:col-span-7 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                      <th className="py-2 pr-2 font-semibold">Acción</th>
                      <th className="py-2 px-2 font-semibold">Prioridad</th>
                      <th className="py-2 px-2 font-semibold">Control ONG</th>
                      <th className="py-2 pl-2 font-semibold">Condición para avanzar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                    {data.arbolSoluciones.matrizPriorizacion.map((row) => (
                      <tr key={row.accion} className={row.prioridad === 'Diferir' ? 'bg-[#FDF6F6] dark:bg-[#241515]' : ''}>
                        <td className="py-2.5 pr-2 font-medium">{row.accion}</td>
                        <td className="py-2.5 px-2 whitespace-nowrap font-semibold">{row.prioridad}</td>
                        <td className="py-2.5 px-2">{row.controlOng}</td>
                        <td className="py-2.5 pl-2">{row.condicionAvanzar}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-5 h-60">
                <p className="text-xs font-semibold text-[#57534E] dark:text-[#A8A29E] mb-2">
                  Matriz referencial Impacto vs. Esfuerzo (preselección de escritorio)
                </p>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={matrixChart} layout="vertical" margin={{ left: 10, right: 15 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD3" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <YAxis dataKey="accion" type="category" width={135} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="Impacto" fill="#1A4D2E" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="Esfuerzo" fill="#D9A026" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* M2.2 Identidad institucional */}
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-5">
            <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
              M2.2 Identidad institucional: Misión, Visión y 8 Valores (tarjetas clicables)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-[#1A4D2E] text-white space-y-1.5">
                <p className="text-xs text-[#BBF7D0]">Misión (propuesta)</p>
                <p className="text-sm leading-relaxed">{data.identidad.misionPropuesta}</p>
              </div>
              <div className="p-4 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-1.5">
                <p className="text-xs font-semibold text-[#6B4423] dark:text-[#E5B88B]">Visión a 3 años (propuesta)</p>
                <p className="text-xs leading-relaxed">{data.identidad.vision3AniosPropuesta}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {data.identidad.valores.map((v, idx) => (
                <button
                  key={v.valor}
                  type="button"
                  onClick={() => setSelectedValueIdx(idx)}
                  className={`text-left p-3.5 rounded-lg border transition-colors ${
                    selectedValueIdx === idx
                      ? 'bg-[#E8F3EB] border-[#1A4D2E] dark:bg-[#162C1E] dark:border-[#539E6E]'
                      : 'bg-[#FAF8F3] dark:bg-[#1E231C] border-[#E5DFD3] dark:border-[#2E352C] hover:bg-[#EFECE3]'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">{v.valor}</p>
                  <p className="text-xs text-[#44403C] dark:text-[#D6D3CD] mt-1">{v.regla}</p>
                </button>
              ))}
            </div>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{data.identidad.estado}</p>
          </section>
        </div>
      )}

      {/* M2.3 - M2.6 */}
      {subTab === 'm2_3_6' && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                M2.3 Estrategia externa y puerta de decisión
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {data.estrategiaExterna.objetivos.map((o) => (
                  <div key={o.numero} className="p-3 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C]">
                    <p className="text-xs font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">{o.numero}. {o.titulo}</p>
                    <p className="text-xs mt-1">{o.detalle}</p>
                  </div>
                ))}
              </div>
              <div className="p-3.5 rounded-lg bg-[#FEF7E0] border border-[#F3DC8D] dark:bg-[#2E250B] dark:border-[#5C4813] text-xs space-y-1">
                <p className="font-semibold">Puerta de decisión para ampliar (6 criterios)</p>
                <p>{data.estrategiaExterna.puertaDecisionCriterios.join(' · ')}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#E8F3EB] border border-[#B7DBC2] dark:bg-[#162C1E] dark:border-[#265134]">
                  <p className="font-semibold text-[#14532D] dark:text-[#86EFAC]">Sí, como candidato</p>
                  <p className="mt-1">{data.estrategiaExterna.serviciosSi}</p>
                </div>
                <div className="p-3 rounded-lg bg-[#FDF6F6] border border-[#E8C5C5] dark:bg-[#241515] dark:border-[#4C2424]">
                  <p className="font-semibold text-[#991B1B] dark:text-[#FCA5A5]">No, sin acreditación</p>
                  <p className="mt-1">{data.estrategiaExterna.serviciosNo}</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                M2.4 Estrategia interna: 9 procesos y ciclo MEAL
              </h3>
              <div className="space-y-2 text-xs">
                <p className="font-semibold text-[#6B4423] dark:text-[#E5B88B]">Equipo mínimo por funciones</p>
                <p>{data.estrategiaInterna.equipoMinimoFunciones.join(' · ')}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C]">
                  <p className="font-semibold mb-1.5">8 brechas por evaluar</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {data.estrategiaInterna.brechasEvaluar.map((b) => <li key={b}>{b}</li>)}
                  </ul>
                </div>
                <div className="p-3 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C]">
                  <p className="font-semibold mb-1.5">9 procesos prioritarios</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {data.estrategiaInterna.nueveProcesosPrioritarios.map((p) => <li key={p}>{p}</li>)}
                  </ul>
                </div>
              </div>
              <p className="text-xs text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                <strong>Ciclo MEAL:</strong> {data.estrategiaInterna.cicloMeal}
              </p>
            </div>
          </section>

          {/* M2.5 Matriz Estratégica */}
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                M2.5 Matriz estratégica OE-01…OE-06 (ninguna meta inventada)
              </h3>
              <button
                type="button"
                onClick={() =>
                  exportToCsv(
                    'M2_5_matriz_estrategica.csv',
                    ['Clave', 'Objetivo estratégico', 'Indicador principal', 'Meta', 'Responsable'],
                    data.matrizEstrategica.objetivos.map((o) => [
                      o.clave,
                      o.objetivo,
                      o.indicadorPrincipal,
                      o.meta,
                      o.responsable,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV matriz</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                    <th className="py-2 pr-2 font-semibold">Clave</th>
                    <th className="py-2 px-2 font-semibold">Objetivo</th>
                    <th className="py-2 px-2 font-semibold">Indicador principal</th>
                    <th className="py-2 px-2 font-semibold">Meta</th>
                    <th className="py-2 pl-2 font-semibold">Responsable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                  {data.matrizEstrategica.objetivos.map((obj) => (
                    <tr key={obj.clave}>
                      <td className="py-2.5 pr-2 font-mono font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">{obj.clave}</td>
                      <td className="py-2.5 px-2 font-medium">{obj.objetivo}</td>
                      <td className="py-2.5 px-2">{obj.indicadorPrincipal}</td>
                      <td className="py-2.5 px-2 font-medium text-[#6B4423] dark:text-[#E5B88B]">{obj.meta}</td>
                      <td className="py-2.5 pl-2">{obj.responsable}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* M2.6 Iniciativas A-D */}
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
            <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
              M2.6 Iniciativas estratégicas A–D (con responsable, coste y puerta)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {data.iniciativas.lista.map((ini) => (
                <div key={ini.codigo} className="p-4 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-2">
                  <p className="text-sm font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">
                    {ini.codigo} · {ini.titulo}
                  </p>
                  <p className="text-xs leading-relaxed">{ini.descripcion}</p>
                  <div className="pt-2 border-t border-[#E5DFD3] dark:border-[#2E352C] text-[11px] space-y-1 text-[#57534E] dark:text-[#A8A29E]">
                    <p><strong>Responsable:</strong> {ini.responsable}</p>
                    <p><strong>Coste:</strong> {ini.coste}</p>
                    <p><strong>Puerta:</strong> {ini.puerta}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* M2.7 POA AÑO 1, 2, 3 + ESTRÉS */}
      {subTab === 'm2_7' && (
        <div className="space-y-6">
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                  M2.7 Plan Operativo Anual (POA Año 1, Año 2 y Año 3)
                </h3>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  ACT-19 (Año 2) en $0 sin financiador; ACT-16 y ACT-18 (Año 3) en rojo sin financiador.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'comparador', label: 'Comparador 3 años' },
                  { id: 'anio1', label: 'POA Año 1 ($1,623,688)' },
                  { id: 'anio2', label: 'POA Año 2 ($1,344,391)' },
                  { id: 'anio3', label: 'POA Año 3 ($571,865)' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPoaYearTab(t.id as typeof poaYearTab)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                      poaYearTab === t.id
                        ? 'bg-[#6B4423] text-white'
                        : 'bg-[#F5F2EA] dark:bg-[#222720] hover:bg-[#EAE5D9]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {poaYearTab === 'comparador' && (
              <div className="space-y-4">
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={poaComparatorChart} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD3" />
                      <XAxis dataKey="anio" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                      <Tooltip formatter={(val) => formatMxn(Number(val ?? 0))} />
                      <Bar dataKey="Requerido" fill="#1A4D2E" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Confirmado en plan" fill="#D9A026" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Disponible tras recorte" fill="#6B4423" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Brecha" fill="#B91C1C" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C]">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-semibold">Año 1 · Validar</span>
                      <SemaphoreBadge status="ambar" customLabel="86.4 % en plan" />
                    </div>
                    <p>Requerido: {formatMxn(data.poa.anio1.total)} · Brecha: {formatMxn(data.poa.anio1.brecha)}</p>
                    <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] mt-1">{data.poa.anio1.notaCostosPiloto}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C]">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-semibold">Año 2 · Aplicar (Condicional)</span>
                      <SemaphoreBadge status="verde" customLabel="100 % en plan" />
                    </div>
                    <p>Requerido: {formatMxn(data.poa.anio2.total)} · ACT-19 sin financiador ($0)</p>
                    <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] mt-1">{data.poa.anio2.notaCondicional}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C]">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-semibold">Año 3 · Decidir</span>
                      <SemaphoreBadge status="rojo" customLabel="ACT-16 y 18 en rojo" />
                    </div>
                    <p>Requerido: {formatMxn(data.poa.anio3.total)} · Brecha: {formatMxn(data.poa.anio3.brecha)}</p>
                    <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] mt-1">{data.poa.anio3.notaEvaluacion}</p>
                  </div>
                </div>
              </div>
            )}

            {poaYearTab === 'anio1' && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <p className="text-xs text-[#44403C] dark:text-[#D6D3CD] max-w-3xl">{data.poa.anio1.objetivo}</p>
                  <button
                    type="button"
                    onClick={() =>
                      exportToCsv(
                        'M2_7_POA_Anio1.csv',
                        ['Clave', 'Actividad', 'Periodo', 'Responsable', 'Presupuesto', 'Financiador', 'Estado'],
                        data.poa.anio1.actividades.map((a) => [
                          a.clave,
                          a.actividad,
                          a.periodo,
                          a.responsable,
                          a.presupuestoTexto,
                          a.financiador,
                          a.estado,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV Año 1</span>
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                        <th className="py-2 pr-2 font-semibold">Clave</th>
                        <th className="py-2 px-2 font-semibold">Actividad</th>
                        <th className="py-2 px-2 font-semibold">Periodo</th>
                        <th className="py-2 px-2 font-semibold">Responsable</th>
                        <th className="py-2 px-2 text-right font-semibold">Presupuesto</th>
                        <th className="py-2 pl-2 font-semibold">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                      {data.poa.anio1.actividades.map((act) => {
                        const recortePct = poaInput.recorteAnio1Pct;
                        const isCore = ['ACT-01', 'ACT-02', 'ACT-04', 'ACT-05', 'ACT-06', 'ACT-07'].includes(act.clave);
                        const simRed = recortePct > 30 || (!isCore && recortePct >= 15);
                        return (
                          <tr key={act.clave}>
                            <td className="py-2 pr-2 font-mono font-semibold">{act.clave}</td>
                            <td className="py-2 px-2">{act.actividad}</td>
                            <td className="py-2 px-2 whitespace-nowrap">{act.periodo}</td>
                            <td className="py-2 px-2">{act.responsable}</td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums">{act.presupuestoTexto}</td>
                            <td className="py-2 pl-2">
                              <SemaphoreBadge
                                status={simRed ? 'rojo' : act.semaforo}
                                customLabel={simRed ? 'Diferida/En riesgo por recorte' : act.estado}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {poaYearTab === 'anio2' && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <p className="text-xs text-[#44403C] dark:text-[#D6D3CD] max-w-3xl">{data.poa.anio2.notaCondicional}</p>
                  <button
                    type="button"
                    onClick={() =>
                      exportToCsv(
                        'M2_7_POA_Anio2.csv',
                        ['Clave', 'Actividad', 'Periodo', 'Indicador', 'Presupuesto (MXN)', 'Financiador', 'Estado'],
                        data.poa.anio2.actividades.map((a) => [
                          a.clave,
                          a.actividad,
                          a.periodo,
                          a.indicador,
                          a.presupuesto,
                          a.financiador,
                          a.estado,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV Año 2</span>
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                        <th className="py-2 pr-2 font-semibold">Clave</th>
                        <th className="py-2 px-2 font-semibold">Actividad</th>
                        <th className="py-2 px-2 font-semibold">Periodo</th>
                        <th className="py-2 px-2 text-right font-semibold">Presupuesto</th>
                        <th className="py-2 pl-2 font-semibold">Semáforo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                      {data.poa.anio2.actividades.map((act) => {
                        const recortePct = poaInput.recorteAnio2Pct;
                        const isCore = ['ACT-12', 'ACT-13'].includes(act.clave);
                        const simRed = act.semaforo === 'rojo' || recortePct > 35 || (!isCore && recortePct >= 20);
                        return (
                          <tr key={act.clave} className={act.semaforo === 'rojo' ? 'bg-[#FDF6F6] dark:bg-[#241515]' : ''}>
                            <td className="py-2 pr-2 font-mono font-semibold">{act.clave}</td>
                            <td className="py-2 px-2">{act.actividad}</td>
                            <td className="py-2 px-2 whitespace-nowrap">{act.periodo}</td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums">
                              {formatMxnDecimals(act.presupuesto)}
                            </td>
                            <td className="py-2 pl-2">
                              <SemaphoreBadge
                                status={simRed ? 'rojo' : act.semaforo}
                                customLabel={act.semaforo === 'rojo' ? 'Rojo · Sin financiador asegurado' : simRed ? 'En riesgo por recorte' : act.estado}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {poaYearTab === 'anio3' && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <p className="text-xs text-[#44403C] dark:text-[#D6D3CD] max-w-3xl">{data.poa.anio3.notaEvaluacion}</p>
                  <button
                    type="button"
                    onClick={() =>
                      exportToCsv(
                        'M2_7_POA_Anio3.csv',
                        ['Clave', 'Actividad', 'Periodo', 'Responsable', 'Presupuesto (MXN)', 'Financiador', 'Estado'],
                        data.poa.anio3.actividades.map((a) => [
                          a.clave,
                          a.actividad,
                          a.periodo,
                          a.responsable,
                          a.presupuesto,
                          a.financiador,
                          a.estado,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV Año 3</span>
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                        <th className="py-2 pr-2 font-semibold">Clave</th>
                        <th className="py-2 px-2 font-semibold">Actividad</th>
                        <th className="py-2 px-2 font-semibold">Responsable</th>
                        <th className="py-2 px-2 text-right font-semibold">Presupuesto</th>
                        <th className="py-2 pl-2 font-semibold">Semáforo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                      {data.poa.anio3.actividades.map((act) => (
                        <tr key={act.clave} className={act.semaforo === 'rojo' ? 'bg-[#FDF6F6] dark:bg-[#241515]' : ''}>
                          <td className="py-2 pr-2 font-mono font-semibold">{act.clave}</td>
                          <td className="py-2 px-2">{act.actividad}</td>
                          <td className="py-2 px-2">{act.responsable}</td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">
                            {formatMxnDecimals(act.presupuesto)}
                          </td>
                          <td className="py-2 pl-2">
                            <SemaphoreBadge
                              status={act.semaforo}
                              customLabel={act.semaforo === 'rojo' ? 'Rojo · Sin financiador' : act.estado}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* Prueba de estrés POA */}
          <StressPanelShell
            titulo="POA y recorte presupuestal por año (M2.7)"
            subtitulo="Simula recortes de 0–60 % por año. El sistema protege el núcleo mínimo viable (C1 + C2) y señala qué actividades quedan en rojo."
            semaforo={poaStress.semaforo}
            esSimulado={poaStress.isModified}
            explicacion={poaStress.explicacion}
            formula={poaStress.formula}
            onReset={onResetPoa}
            onExportCsv={() =>
              exportToCsv(
                'M2_7_estres_recorte_poa.csv',
                ['Año', 'Base (MXN)', 'Recorte (%)', 'Disponible (MXN)', 'Núcleo campo C1+C2 (MXN)'],
                poaStress.anios.map((a) => [a.anio, a.base, `${a.recortePct}%`, a.disponible, a.nucleoCampo])
              )
            }
            onExportPdf={() =>
              onPrintReport({
                titulo: 'Prueba de Estrés · Recorte Presupuestal POA (M2.7)',
                modulo: 'M2. Planeación Operativa',
                fecha: overviewData.corteInformacion,
                esSimulado: poaStress.isModified,
                semaforo: poaStress.semaforo,
                resumen: poaStress.explicacion,
                formula: poaStress.formula,
                metricas: [
                  { etiqueta: 'Presupuesto base total', valor: formatMxn(poaStress.totalBase) },
                  { etiqueta: 'Disponible simulado', valor: formatMxn(poaStress.totalDisp) },
                  { etiqueta: 'Recorte total', valor: formatMxn(poaStress.recorteTotalMxn) },
                ],
              })
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { key: 'recorteAnio1Pct' as const, label: 'Recorte Año 1', val: poaInput.recorteAnio1Pct, disp: poaStress.anios[0].disponible },
                { key: 'recorteAnio2Pct' as const, label: 'Recorte Año 2', val: poaInput.recorteAnio2Pct, disp: poaStress.anios[1].disponible },
                { key: 'recorteAnio3Pct' as const, label: 'Recorte Año 3', val: poaInput.recorteAnio3Pct, disp: poaStress.anios[2].disponible },
              ].map((ctrl) => (
                <div key={ctrl.key} className="p-3 bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] rounded-lg space-y-2">
                  <div className="flex justify-between text-xs">
                    <label htmlFor={`slider-${ctrl.key}`} className="font-medium">{ctrl.label}</label>
                    <span className="font-mono tabular-nums">{ctrl.val} %</span>
                  </div>
                  <input
                    id={`slider-${ctrl.key}`}
                    type="range"
                    min={0}
                    max={60}
                    value={ctrl.val}
                    onChange={(e) => onChangePoaInput({ ...poaInput, [ctrl.key]: Number(e.target.value) })}
                    className="w-full accent-[#6B4423]"
                  />
                  <p className="text-[11px] font-mono text-[#57534E] dark:text-[#A8A29E]">
                    Disponible: {formatMxn(ctrl.disp)}
                  </p>
                </div>
              ))}
            </div>
          </StressPanelShell>
        </div>
      )}

      {/* M2.8 GOBERNANZA */}
      {subTab === 'm2_8' && (
        <div className="space-y-6">
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#1A4D2E] dark:text-[#86EFAC]" />
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                M2.8 Gobernanza: cinco planos separados y 8 áreas
              </h3>
            </div>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{data.gobernanza.notaEstatutos}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.gobernanza.planos.map((pl) => (
                <div key={pl.area} className="p-3.5 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">{pl.area}</span>
                    <span className="text-[11px] font-mono text-[#6B4423] dark:text-[#E5B88B]">{pl.estado}</span>
                  </div>
                  <p className="text-xs font-medium">{pl.responsable}</p>
                  <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">{pl.rol}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-3">
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                Separación de funciones (Matriz RACI base)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C]">
                      <th className="py-2 pr-2 font-semibold">Decisión</th>
                      <th className="py-2 px-2 font-semibold">Aprueba (A)</th>
                      <th className="py-2 px-2 font-semibold">Ejecuta (R)</th>
                      <th className="py-2 pl-2 font-semibold">Consulta / Informa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                    {data.gobernanza.raci.map((r) => (
                      <tr key={r.decision}>
                        <td className="py-2 pr-2 font-medium">{r.decision}</td>
                        <td className="py-2 px-2">{r.aprueba}</td>
                        <td className="py-2 px-2">{r.ejecuta}</td>
                        <td className="py-2 pl-2">{r.consultaInforma}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs p-3 rounded-lg bg-[#FEF7E0] border border-[#F3DC8D] dark:bg-[#2E250B] dark:border-[#5C4813]">
                <strong>Regla de pagos:</strong> {data.gobernanza.reglaPagos}
              </p>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-3">
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                Controles financieros mínimos
              </h3>
              <div className="space-y-2">
                {data.gobernanza.controlesFinancieros.map((c) => (
                  <div key={c.control} className="p-2.5 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] text-xs flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1A4D2E] dark:text-[#86EFAC] mt-0.5 shrink-0" />
                    <div>
                      <span className="font-semibold">{c.control}: </span>
                      <span>{c.regla}</span>
                      <span className="text-[#57534E] dark:text-[#A8A29E]"> ({c.evidencia})</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
            <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
              Transparencia, ética, quejas, riesgos y continuidad operativa
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-1">
                <p className="font-semibold">Conflictos de interés y compras</p>
                <p>{data.gobernanza.conflictosInteres}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-1">
                <p className="font-semibold">Quejas y retroalimentación segura</p>
                <p>{data.gobernanza.quejasRetroalimentacion}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-1">
                <p className="font-semibold">Sucesión de puestos críticos</p>
                <p>{data.gobernanza.sucesion}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-1">
                <p className="font-semibold">Continuidad operativa</p>
                <p>{data.gobernanza.continuidadOperativa}</p>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
