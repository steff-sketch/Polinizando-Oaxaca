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
  Download,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  M1DiagnosticoData,
  OverviewData,
  ProblemTreeData,
} from '../../types/dashboard';
import {
  exportToCsv,
  formatMxn,
  formatNumber,
  type PrintableReportData,
} from '../../utils/exportUtils';
import {
  calculatePopulationStress,
  evaluateTocStress,
  type PopulationStressInput,
} from '../../utils/stressEngine';
import {
  EvidenceCitationButton,
  SemaphoreBadge,
  StressPanelShell,
} from '../ui/SharedUI';

type M1SubTab =
  | 'm1_1'
  | 'm1_2_3'
  | 'm1_4_7'
  | 'm1_8_9'
  | 'm1_10_12';

interface Module1Props {
  data: M1DiagnosticoData;
  overviewData: OverviewData;
  popInput: PopulationStressInput;
  onChangePopInput: (next: PopulationStressInput) => void;
  onResetPop: () => void;
  activeTocScenarios: string[];
  onToggleTocScenario: (id: string) => void;
  onResetToc: () => void;
  failedAssumptions: string[];
  onToggleAssumption: (id: string) => void;
  onResetAssumptions: () => void;
  onPrintReport: (report: PrintableReportData) => void;
  initialSubTab?: M1SubTab;
}

export default function Module1Diagnostico({
  data,
  overviewData,
  popInput,
  onChangePopInput,
  onResetPop,
  activeTocScenarios,
  onToggleTocScenario,
  onResetToc,
  failedAssumptions,
  onToggleAssumption,
  onResetAssumptions,
  onPrintReport,
  initialSubTab = 'm1_1',
}: Module1Props) {
  const [subTab, setSubTab] = useState<M1SubTab>(initialSubTab);

  // M1.1 Árbol del problema editable visualmente (en memoria)
  const [problemTree, setProblemTree] = useState<ProblemTreeData>(data.problemaPagina.arbolProblema);
  const [newCause, setNewCause] = useState('');
  const [newEffect, setNewEffect] = useState('');
  const [activeTimelineIdx, setActiveTimelineIdx] = useState(2);

  // M1.3 Superficie disputa toggle
  const [surfaceView, setSurfaceView] = useState<'siap' | 'periodistica'>('siap');

  // M1.4 TDA filtro por grado
  const [tdaGradeFilter, setTdaGradeFilter] = useState<string>('TODOS');

  // M1.5 Actores filtro
  const [actorSearch, setActorSearch] = useState('');
  const [actorCapFilter, setActorCapFilter] = useState<string>('TODAS');

  // M1.6 Vacíos filtro
  const [gapFilter, setGapFilter] = useState<string>('TODOS');

  // M1.10 Simulador de línea base (valores de prueba en memoria)
  const [kpiTestValues, setKpiTestValues] = useState<Record<string, string>>({});

  // M1.12 Buscador Oxford
  const [sourceSearch, setSourceSearch] = useState('');

  const popResult = useMemo(() => calculatePopulationStress(popInput), [popInput]);
  const tocResult = useMemo(
    () => evaluateTocStress(activeTocScenarios, data.indicadoresEstres.escenariosEstres),
    [activeTocScenarios, data.indicadoresEstres.escenariosEstres]
  );

  const filteredTda = useMemo(() => {
    if (tdaGradeFilter === 'TODOS') return data.tdaAsimetrico.eslabones;
    return data.tdaAsimetrico.eslabones.filter((e) => e.grado.includes(tdaGradeFilter));
  }, [data.tdaAsimetrico.eslabones, tdaGradeFilter]);

  const filteredActors = useMemo(() => {
    return data.actores.lista.filter((a) => {
      const matchCap =
        actorCapFilter === 'TODAS' ||
        a.capacidad.toLowerCase().includes(actorCapFilter.toLowerCase());
      const q = actorSearch.trim().toLowerCase();
      const matchSearch =
        !q ||
        a.actor.toLowerCase().includes(q) ||
        a.queHace.toLowerCase().includes(q) ||
        a.dondeTrabaja.toLowerCase().includes(q);
      return matchCap && matchSearch;
    });
  }, [data.actores.lista, actorCapFilter, actorSearch]);

  const filteredSources = useMemo(() => {
    const q = sourceSearch.trim().toLowerCase();
    if (!q) return data.fuentesOxford;
    return data.fuentesOxford.filter(
      (f) =>
        f.citaOxford.toLowerCase().includes(q) ||
        f.secciones.some((s) => s.toLowerCase().includes(q)) ||
        String(f.id) === q
    );
  }, [data.fuentesOxford, sourceSearch]);

  const exportGeoData = data.geografia.municipios.map((m) => ({
    municipio: m.nombre,
    participacion: m.participacionPct ?? 0,
    toneladas: m.toneladas ?? 0,
  }));

  const jumpToSources = () => {
    setSubTab('m1_10_12');
    setTimeout(() => {
      document.getElementById('fuentes-oxford-anchor')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  return (
    <div className="space-y-6">
      {/* Encabezado y sub-navegación del Diagnóstico */}
      <div className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#6B4423] dark:text-[#E5B88B] font-medium">
              Módulo 1 · Revista Diagnóstica (págs. 1–17 del PDF)
            </p>
            <h2 className="text-2xl font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
              Diagnóstico territorial, TDA asimétrico y Teoría del Cambio
            </h2>
          </div>
          <EvidenceCitationButton
            fuenteIds={[21]}
            grado="B"
            fuentes={data.fuentesOxford}
            onJumpToSources={jumpToSources}
          />
        </div>

        <nav aria-label="Subsecciones del Diagnóstico" className="flex flex-wrap gap-1.5 pt-2 border-t border-[#ECE7DD] dark:border-[#2B3129]">
          {[
            { id: 'm1_1', label: 'M1.1 Problema y árbol' },
            { id: 'm1_2_3', label: 'M1.2–1.3 Población y geografía' },
            { id: 'm1_4_7', label: 'M1.4–1.7 TDA, actores y vacíos' },
            { id: 'm1_8_9', label: 'M1.8–1.9 Teoría del Cambio y supuestos' },
            { id: 'm1_10_12', label: 'M1.10–1.12 Indicadores, 10 escenarios y Oxford' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as M1SubTab)}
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

      {/* M1.1 EL PROBLEMA EN UNA PÁGINA */}
      {subTab === 'm1_1' && (
        <div className="space-y-6">
          {/* Ciclo de 4 pasos */}
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                M1.1 El problema en una página
              </h3>
              <EvidenceCitationButton
                fuenteIds={[5, 6, 11, 21]}
                grado="C"
                fuentes={data.fuentesOxford}
                onJumpToSources={jumpToSources}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {data.problemaPagina.cicloCuatroPasos.map((step) => (
                <div
                  key={step.paso}
                  className="p-4 rounded-lg border border-[#E5DFD3] dark:border-[#2E352C] bg-[#FAF8F3] dark:bg-[#1E231C] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-semibold text-[#6B4423] dark:text-[#E5B88B]">
                      {step.paso}. {step.titulo}
                    </span>
                    <EvidenceCitationButton
                      fuenteIds={step.fuenteIds}
                      fuentes={data.fuentesOxford}
                      onJumpToSources={jumpToSources}
                    />
                  </div>
                  <p className="text-xs text-[#292524] dark:text-[#E7E3DA] leading-relaxed">
                    {step.detalle}
                  </p>
                </div>
              ))}
            </div>

            {/* Alerta Categoría C obligatoria */}
            <div className="p-4 rounded-lg bg-[#FEF7E0] border border-[#F3DC8D] dark:bg-[#2E250B] dark:border-[#5C4813] flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#854D0E] dark:text-[#FDE047] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#713F12] dark:text-[#FEF08A]">
                  {data.problemaPagina.testimonio50.texto} (Categoría {data.problemaPagina.testimonio50.categoria})
                </p>
                <p className="text-xs text-[#854D0E] dark:text-[#FDE047]">
                  {data.problemaPagina.testimonio50.advertencia}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-[#FDF6F6] border border-[#E8C5C5] dark:bg-[#241515] dark:border-[#4C2424] space-y-1">
                <h4 className="text-sm font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                  Sin aviso, no hay defensa
                </h4>
                <p className="text-xs text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                  {data.problemaPagina.sinAviso}
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[#F3F7F4] border border-[#C7DDD0] dark:bg-[#16231A] dark:border-[#294432] space-y-1">
                <h4 className="text-sm font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">
                  No es un conflicto de personas
                </h4>
                <p className="text-xs text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                  {data.problemaPagina.conflictoCalendarios}
                </p>
              </div>
            </div>
          </section>

          {/* Línea de tiempo interactiva */}
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
            <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
              El conflicto en el tiempo (2017 → Hoy)
            </h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {data.problemaPagina.lineaTiempo.map((item, idx) => (
                <button
                  key={item.hito}
                  type="button"
                  onClick={() => setActiveTimelineIdx(idx)}
                  className={`text-left p-3.5 rounded-lg border transition-colors ${
                    activeTimelineIdx === idx
                      ? 'bg-[#1A4D2E] text-white border-[#1A4D2E]'
                      : 'bg-[#FAF8F3] dark:bg-[#1E231C] border-[#E5DFD3] dark:border-[#2E352C] hover:bg-[#EFECE3]'
                  }`}
                >
                  <p className="text-xs font-mono font-semibold">{item.hito}</p>
                  <p className="text-sm font-semibold mt-1">{item.titulo}</p>
                  <p className={`text-[11px] mt-1 ${activeTimelineIdx === idx ? 'text-[#D9F2DF]' : 'text-[#57534E] dark:text-[#A8A29E]'}`}>
                    Evidencia {item.grado}
                  </p>
                </button>
              ))}
            </div>
            <div className="p-4 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-[#292524] dark:text-[#E7E3DA]">
                {data.problemaPagina.lineaTiempo[activeTimelineIdx].detalle}
              </p>
              <EvidenceCitationButton
                fuenteIds={data.problemaPagina.lineaTiempo[activeTimelineIdx].fuenteIds}
                grado={data.problemaPagina.lineaTiempo[activeTimelineIdx].grado}
                fuentes={data.fuentesOxford}
                onJumpToSources={jumpToSources}
              />
            </div>
          </section>

          {/* Árbol del problema editable visualmente */}
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                  Árbol del problema (diagrama editable en sesión)
                </h3>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  Edita o agrega nodos en memoria para talleres de análisis sin alterar el archivo base.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProblemTree(data.problemaPagina.arbolProblema)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg hover:bg-[#F5F2EB] dark:hover:bg-[#232921]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar árbol PDF</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Causas */}
              <div className="p-4 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-3">
                <h4 className="text-sm font-semibold text-[#6B4423] dark:text-[#E5B88B]">
                  Causas (Raíces)
                </h4>
                <ul className="space-y-2">
                  {problemTree.causas.map((c, i) => (
                    <li key={i} className="flex items-start justify-between gap-2 text-xs bg-white dark:bg-[#151813] p-2.5 rounded border border-[#E5DFD3] dark:border-[#2E352C]">
                      <span>{c}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setProblemTree({
                            ...problemTree,
                            causas: problemTree.causas.filter((_, idx) => idx !== i),
                          })
                        }
                        aria-label={`Quitar causa ${c}`}
                        className="text-stone-400 hover:text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newCause}
                    onChange={(e) => setNewCause(e.target.value)}
                    placeholder="Agregar hipótesis de causa..."
                    className="flex-1 px-2.5 py-1.5 text-xs rounded border border-[#D6CEBE] dark:border-[#384036] bg-white dark:bg-[#151813]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCause.trim()) return;
                      setProblemTree({ ...problemTree, causas: [...problemTree.causas, newCause.trim()] });
                      setNewCause('');
                    }}
                    className="px-2.5 py-1.5 bg-[#6B4423] text-white rounded text-xs"
                    aria-label="Añadir causa"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Problema central */}
              <div className="p-4 rounded-lg bg-[#1A4D2E] text-white flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold">Problema central (Tronco)</h4>
                  <Edit3 className="w-4 h-4 opacity-80" />
                </div>
                <textarea
                  rows={4}
                  value={problemTree.problemaCentral}
                  onChange={(e) => setProblemTree({ ...problemTree, problemaCentral: e.target.value })}
                  aria-label="Editar problema central"
                  className="w-full p-2.5 text-xs bg-white/10 border border-white/25 rounded text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50"
                />
                <p className="text-[11px] text-[#D9F2DF]">
                  9 años de registro periodístico consistente y ninguna medición oficial de mortandad: por eso el componente central es medir.
                </p>
              </div>

              {/* Efectos */}
              <div className="p-4 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-3">
                <h4 className="text-sm font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                  Efectos (Copa)
                </h4>
                <ul className="space-y-2">
                  {problemTree.efectos.map((ef, i) => (
                    <li key={i} className="flex items-start justify-between gap-2 text-xs bg-white dark:bg-[#151813] p-2.5 rounded border border-[#E5DFD3] dark:border-[#2E352C]">
                      <span>{ef}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setProblemTree({
                            ...problemTree,
                            efectos: problemTree.efectos.filter((_, idx) => idx !== i),
                          })
                        }
                        aria-label={`Quitar efecto ${ef}`}
                        className="text-stone-400 hover:text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newEffect}
                    onChange={(e) => setNewEffect(e.target.value)}
                    placeholder="Agregar efecto observado..."
                    className="flex-1 px-2.5 py-1.5 text-xs rounded border border-[#D6CEBE] dark:border-[#384036] bg-white dark:bg-[#151813]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newEffect.trim()) return;
                      setProblemTree({ ...problemTree, efectos: [...problemTree.efectos, newEffect.trim()] });
                      setNewEffect('');
                    }}
                    className="px-2.5 py-1.5 bg-[#991B1B] text-white rounded text-xs"
                    aria-label="Añadir efecto"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* M1.2 POBLACIÓN Y M1.3 ANÁLISIS GEOGRÁFICO */}
      {subTab === 'm1_2_3' && (
        <div className="space-y-6">
          {/* M1.2 Población */}
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                M1.2 Población: 150 a 227 apicultores (con rango de incertidumbre)
              </h3>
              <EvidenceCitationButton
                fuenteIds={[data.poblacion.fuenteUniversoId, 22]}
                grado={data.poblacion.gradoUniverso}
                fuentes={data.fuentesOxford}
                onJumpToSources={jumpToSources}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C]">
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Universo verificado</p>
                <p className="text-2xl font-mono font-semibold tabular-nums text-[#1A4D2E] dark:text-[#86EFAC] mt-1">
                  {data.poblacion.apicultoresMin}–{data.poblacion.apicultoresMax} apicultores
                </p>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">Evidencia B</p>
              </div>
              <div className="p-4 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C]">
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Referencia 2017</p>
                <p className="text-2xl font-mono font-semibold tabular-nums text-[#6B4423] dark:text-[#E5B88B] mt-1">
                  ~{data.poblacion.colmenasPorApicultorRef2017} colmenas / apicultor
                </p>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">Multiplicador indicativo</p>
              </div>
              <div className="p-4 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C]">
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Orden de magnitud (no es censo)</p>
                <p className="text-2xl font-mono font-semibold tabular-nums text-[#854D0E] dark:text-[#FDE047] mt-1">
                  {formatNumber(data.poblacion.colmenasEstMin)}–{formatNumber(data.poblacion.colmenasEstMax)}
                </p>
                {/* Barra de incertidumbre visual */}
                <div className="mt-2 space-y-1">
                  <div className="h-2.5 w-full bg-[#E6E0D3] dark:bg-[#2C332B] rounded-full relative overflow-hidden">
                    <div
                      className="h-full bg-[#D9A026] rounded-full"
                      style={{ marginLeft: '58%', width: '31%' }}
                    />
                  </div>
                  <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                    Banda de incertidumbre de colmenas (sin censo propio aún)
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {data.poblacion.estratosOficiales.map((est) => (
                <div key={est.estrato} className="p-3.5 rounded-lg border border-[#E5DFD3] dark:border-[#2E352C]">
                  <p className="text-xs font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">
                    Estrato {est.estrato} (Producción para el Bienestar)
                  </p>
                  <p className="text-sm font-medium mt-0.5">{est.criterio}</p>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-lg bg-[#FEF7E0] border border-[#F3DC8D] dark:bg-[#2E250B] dark:border-[#5C4813] text-xs space-y-1">
              <p className="font-semibold text-[#713F12] dark:text-[#FEF08A]">
                {data.poblacion.propuestaValidar.nota} ({data.poblacion.propuestaValidar.fechaPropuesta})
              </p>
              <p className="text-[#854D0E] dark:text-[#FDE047]">
                {data.poblacion.propuestaValidar.productoresDirectos} productores directos · ≥
                {data.poblacion.propuestaValidar.participacionFemeninaMinPct} % participación femenina · ~
                {data.poblacion.propuestaValidar.familiaresIndirectosAprox} familiares indirectos ·{' '}
                {data.poblacion.propuestaValidar.escuelasCampoProductores} productores en escuelas de campo ·{' '}
                {data.poblacion.propuestaValidar.monitoresEquipados} monitores equipados.
              </p>
              <p className="text-[#57534E] dark:text-[#D6D3CD] pt-1">
                {data.poblacion.vacioDesglose} {data.poblacion.puebloHuaveNota.texto}
              </p>
            </div>
          </section>

          {/* M1.3 Análisis Geográfico */}
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                  M1.3 Análisis geográfico: un corredor, cinco municipios
                </h3>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  Participación exportadora de mango (EMEX 2023–2024) y esquema relativo (sin coordenadas inventadas)
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportToCsv(
                    'M1_3_municipios_corredor.csv',
                    ['Municipio', 'Participación exportación (%)', 'Toneladas', 'Característica'],
                    data.geografia.municipios.map((m) => [
                      m.nombre,
                      m.participacionPct ?? 'Corredor manguero',
                      m.toneladas ?? '',
                      m.caracteristica,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg hover:bg-[#F5F2EB] dark:hover:bg-[#232921]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV municipios</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={exportGeoData} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD3" />
                    <XAxis type="number" domain={[0, 70]} unit=" %" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="municipio" type="category" width={150} tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(val, name) =>
                        name === 'participacion' ? `${val ?? 0} %` : `${formatNumber(Number(val ?? 0))} t`
                      }
                    />
                    <Bar dataKey="participacion" fill="#1A4D2E" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Mapa esquemático relativo (no a escala) */}
              <div className="lg:col-span-6 bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#6B4423] dark:text-[#E5B88B]">
                    El corredor de un vistazo · Orden relativo (no a escala)
                  </span>
                  <EvidenceCitationButton
                    fuenteIds={[12, 13, 22]}
                    grado="B"
                    fuentes={data.fuentesOxford}
                    onJumpToSources={jumpToSources}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  {[...data.geografia.municipios]
                    .sort((a, b) => a.ordenCorredor - b.ordenCorredor)
                    .map((m) => (
                      <div
                        key={m.nombre}
                        className="p-2.5 rounded-lg border border-[#D6CEBE] dark:border-[#343B32] bg-white dark:bg-[#151813] flex flex-col justify-between"
                      >
                        <p className="text-[11px] font-semibold text-[#1A4D2E] dark:text-[#86EFAC] leading-tight">
                          {m.ordenCorredor}. {m.nombre}
                        </p>
                        <p className="text-xs font-mono font-semibold tabular-nums mt-1.5">
                          {m.participacionPct !== null ? `${m.participacionPct} %` : 'Corredor'}
                        </p>
                        <p className="text-[10px] text-[#57534E] dark:text-[#A8A29E] mt-1 leading-snug">
                          {m.caracteristica}
                        </p>
                      </div>
                    ))}
                </div>
                <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                  {data.geografia.notaMapaSinCoordenadas}
                </p>
              </div>
            </div>

            {/* Tarjeta Cifra en Disputa */}
            <div className="p-4 rounded-lg border border-[#E8C5C5] bg-[#FDF6F6] dark:bg-[#241515] dark:border-[#4C2424] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                  Cifra en disputa — No cerrada: superficie de mango
                </h4>
                <div className="inline-flex rounded-lg border border-[#D6CEBE] dark:border-[#384036] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSurfaceView('siap')}
                    className={`px-3 py-1 text-xs font-medium ${
                      surfaceView === 'siap' ? 'bg-[#1A4D2E] text-white' : 'bg-white dark:bg-[#1B1F1A]'
                    }`}
                  >
                    SIAP 2022: 19,211.65 ha
                  </button>
                  <button
                    type="button"
                    onClick={() => setSurfaceView('periodistica')}
                    className={`px-3 py-1 text-xs font-medium ${
                      surfaceView === 'periodistica' ? 'bg-[#991B1B] text-white' : 'bg-white dark:bg-[#1B1F1A]'
                    }`}
                  >
                    Fuentes 2026: 23,000–40,000 ha
                  </button>
                </div>
              </div>
              <p className="text-xs text-[#292524] dark:text-[#E7E3DA]">
                {surfaceView === 'siap'
                  ? 'SIAP 2022 reporta 19,211.65 ha estatales. Si se toma como denominador, la densidad apícola por hectárea aparente es mayor, pero no coincide con las 40,000 ha reportadas en el programa de malatión.'
                  : 'Fuentes periodísticas y gubernamentales citan 23,000 a 40,000 ha (40,000 ha en programa fitosanitario con malatión 2026). Discrepancia pendiente de validación con Sefader y SIAP.'}
              </p>
            </div>
          </section>

          {/* Prueba de estrés Población y Territorio */}
          <StressPanelShell
            titulo="Población y territorio (M1.2–M1.3)"
            subtitulo="Ajusta el rango de apicultores (150–227), colmenas por apicultor y cifra de superficie para observar su impacto en estimación total y cobertura."
            semaforo={popResult.semaforo}
            esSimulado={popResult.isModified}
            explicacion={popResult.explicacion}
            formula={popResult.formula}
            onReset={onResetPop}
            onExportCsv={() =>
              exportToCsv(
                'M1_estres_poblacion_territorio.csv',
                ['Apicultores', 'Colmenas/apicultor', 'Colmenas totales', 'Superficie (ha)', 'Fuente superficie', 'Costo Año 1/apicultor (MXN)', 'Ha/apicultor'],
                [[
                  popInput.apicultores,
                  popInput.colmenasPorApicultor,
                  popResult.colmenasEstimadas,
                  popResult.superficieHa,
                  popResult.etiquetaSuperficie,
                  popResult.costoPorApicultor,
                  popResult.haPorApicultor,
                ]]
              )
            }
            onExportPdf={() =>
              onPrintReport({
                titulo: 'Prueba de Estrés · Población y Territorio (M1.2–M1.3)',
                modulo: 'M1. Diagnóstico',
                fecha: overviewData.corteInformacion,
                esSimulado: popResult.isModified,
                semaforo: popResult.semaforo,
                resumen: popResult.explicacion,
                formula: popResult.formula,
                metricas: [
                  { etiqueta: 'Apicultores en rango', valor: `${popInput.apicultores}` },
                  { etiqueta: 'Colmenas estimadas', valor: formatNumber(popResult.colmenasEstimadas) },
                  { etiqueta: 'Superficie seleccionada', valor: popResult.etiquetaSuperficie },
                  { etiqueta: 'Costo Año 1 / apicultor', valor: formatMxn(popResult.costoPorApicultor) },
                ],
              })
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3 bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] rounded-lg space-y-2">
                <div className="flex justify-between text-xs">
                  <label htmlFor="slider-apicultores" className="font-medium">Apicultores (150–227)</label>
                  <span className="font-mono tabular-nums">{popInput.apicultores}</span>
                </div>
                <input
                  id="slider-apicultores"
                  type="range"
                  min={150}
                  max={227}
                  value={popInput.apicultores}
                  onChange={(e) => onChangePopInput({ ...popInput, apicultores: Number(e.target.value) })}
                  className="w-full accent-[#1A4D2E]"
                />
              </div>

              <div className="p-3 bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] rounded-lg space-y-2">
                <div className="flex justify-between text-xs">
                  <label htmlFor="slider-colmenas" className="font-medium">Colmenas / apicultor</label>
                  <span className="font-mono tabular-nums">{popInput.colmenasPorApicultor}</span>
                </div>
                <input
                  id="slider-colmenas"
                  type="range"
                  min={20}
                  max={60}
                  value={popInput.colmenasPorApicultor}
                  onChange={(e) =>
                    onChangePopInput({ ...popInput, colmenasPorApicultor: Number(e.target.value) })
                  }
                  className="w-full accent-[#D9A026]"
                />
              </div>

              <div className="p-3 bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] rounded-lg space-y-2">
                <label htmlFor="select-superficie" className="text-xs font-medium block">
                  Cifra de superficie (disputa)
                </label>
                <select
                  id="select-superficie"
                  value={popInput.fuenteSuperficie}
                  onChange={(e) =>
                    onChangePopInput({
                      ...popInput,
                      fuenteSuperficie: e.target.value as PopulationStressInput['fuenteSuperficie'],
                    })
                  }
                  className="w-full text-xs p-1.5 rounded border border-[#D6CEBE] dark:border-[#384036] bg-white dark:bg-[#1B1F1A]"
                >
                  <option value="siap">SIAP 2022 estatal (19,211.65 ha)</option>
                  <option value="periodistica_min">Rango mínimo citado (23,000 ha)</option>
                  <option value="periodistica_max">Programa malatión 2026 (40,000 ha)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              <div className="p-3 rounded-lg bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C]">
                <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">Colmenas estimadas</p>
                <p className="text-lg font-mono font-semibold tabular-nums">
                  {formatNumber(popResult.colmenasEstimadas)}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C]">
                <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">Costo Año 1 / apicultor</p>
                <p className="text-lg font-mono font-semibold tabular-nums">
                  {formatMxn(popResult.costoPorApicultor)}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C]">
                <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">Ha mango / apicultor</p>
                <p className="text-lg font-mono font-semibold tabular-nums">
                  {popResult.haPorApicultor} ha
                </p>
              </div>
              <div className="p-3 rounded-lg bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C]">
                <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">Colmenas / 100 ha</p>
                <p className="text-lg font-mono font-semibold tabular-nums">
                  {popResult.colmenasPor100Ha}
                </p>
              </div>
            </div>
          </StressPanelShell>
        </div>
      )}

      {/* M1.4 TDA ASIMÉTRICO, M1.5 ACTORES, M1.6 VACÍOS Y M1.7 BARRERAS */}
      {subTab === 'm1_4_7' && (
        <div className="space-y-6">
          {/* M1.4 TDA Asimétrico */}
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                  M1.4 TDA asimétrico: cadena causal por grado de evidencia (A–F)
                </h3>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  {data.tdaAsimetrico.intro}
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {['TODOS', 'A', 'B', 'C', 'D', 'E'].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setTdaGradeFilter(g)}
                    className={`px-2.5 py-1 text-xs font-mono rounded border ${
                      tdaGradeFilter === g
                        ? 'bg-[#1A4D2E] text-white border-[#1A4D2E]'
                        : 'bg-[#FAF8F3] dark:bg-[#222720] border-[#D6CEBE] dark:border-[#384036]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {filteredTda.map((esl) => {
                const isWeak = esl.grado === 'D' || esl.grado === 'E' || esl.grado === 'F';
                return (
                  <div
                    key={esl.id}
                    className={`p-3 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      isWeak
                        ? 'bg-[#FDF6F6] border-[#E8C5C5] dark:bg-[#241515] dark:border-[#4C2424]'
                        : 'bg-[#FAF8F3] border-[#E5DFD3] dark:bg-[#1E231C] dark:border-[#2E352C]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-white dark:bg-[#141712] border border-[#D6CEBE] dark:border-[#343B32]">
                        {esl.grado}
                      </span>
                      <div>
                        <p className="text-sm font-semibold">{esl.eslabon}</p>
                        <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{esl.detalle}</p>
                      </div>
                    </div>
                    <EvidenceCitationButton
                      fuenteIds={esl.fuenteIds}
                      grado={esl.grado}
                      fuentes={data.fuentesOxford}
                      onJumpToSources={jumpToSources}
                    />
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-lg bg-[#E8F3EB] border border-[#B7DBC2] dark:bg-[#162C1E] dark:border-[#265134] text-xs space-y-1">
                <p className="font-semibold text-[#14532D] dark:text-[#86EFAC]">SÓLIDO (Grado B)</p>
                <p>{data.tdaAsimetrico.solido}</p>
              </div>
              <div className="p-4 rounded-lg bg-[#FDF6F6] border border-[#E8C5C5] dark:bg-[#241515] dark:border-[#4C2424] text-xs space-y-1">
                <p className="font-semibold text-[#991B1B] dark:text-[#FCA5A5]">HIPOTÉTICO — NO PROMETERLO (Grado E)</p>
                <p>{data.tdaAsimetrico.hipotetico}</p>
              </div>
            </div>
          </section>

          {/* M1.5 Actores */}
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                  M1.5 Actores existentes y el vacío de «quién falta»
                </h3>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  {data.actores.lecturaMapa}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-stone-400" />
                  <input
                    type="text"
                    value={actorSearch}
                    onChange={(e) => setActorSearch(e.target.value)}
                    placeholder="Buscar actor..."
                    className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-[#FAF8F3] dark:bg-[#1E231C]"
                  />
                </div>
                <select
                  value={actorCapFilter}
                  onChange={(e) => setActorCapFilter(e.target.value)}
                  aria-label="Filtrar por capacidad"
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-[#FAF8F3] dark:bg-[#1E231C]"
                >
                  <option value="TODAS">Todas las capacidades</option>
                  <option value="Alta">Capacidad Alta</option>
                  <option value="Media">Capacidad Media</option>
                  <option value="Facilitación">Facilitación (ONG)</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    exportToCsv(
                      'M1_5_actores.csv',
                      ['Actor', 'Tipo', 'Qué hace', 'A quién atiende', 'Dónde trabaja', 'Capacidad', 'Relación', 'Monitoreo', 'Mediación'],
                      filteredActors.map((a) => [
                        a.actor,
                        a.tipo,
                        a.queHace,
                        a.aQuienAtiende,
                        a.dondeTrabaja,
                        a.capacidad,
                        a.relacion,
                        a.cubreMonitoreo ? 'Sí' : 'No',
                        a.cubreMediacion ? 'Sí' : 'No',
                      ])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                    <th className="py-2 pr-3 font-semibold">Actor</th>
                    <th className="py-2 px-2 font-semibold">Qué hace</th>
                    <th className="py-2 px-2 font-semibold">Dónde</th>
                    <th className="py-2 px-2 font-semibold">Capacidad / Relación</th>
                    <th className="py-2 pl-2 font-semibold">Monitoreo / Mediación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                  {filteredActors.map((a) => (
                    <tr key={a.actor} className={a.cubreMonitoreo ? 'bg-[#EBF4EE] dark:bg-[#192A1E]' : ''}>
                      <td className="py-2.5 pr-3 align-top">
                        <div className="font-semibold">{a.actor}</div>
                        <div className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">{a.tipo}</div>
                      </td>
                      <td className="py-2.5 px-2 align-top max-w-xs">{a.queHace}</td>
                      <td className="py-2.5 px-2 align-top">{a.dondeTrabaja}</td>
                      <td className="py-2.5 px-2 align-top max-w-xs">
                        <span className="font-semibold">{a.capacidad}.</span> {a.relacion}
                      </td>
                      <td className="py-2.5 pl-2 align-top whitespace-nowrap">
                        {a.cubreMonitoreo ? (
                          <SemaphoreBadge status="resiste" customLabel="Cubre vacío central" />
                        ) : (
                          <span className="text-[#991B1B] dark:text-[#FCA5A5] font-medium">Nadie (0 / 0)</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* M1.6 Vacíos y M1.7 Barreras y Diferenciador */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                  M1.6 Método, duplicaciones y matriz de vacíos
                </h3>
                <select
                  value={gapFilter}
                  onChange={(e) => setGapFilter(e.target.value)}
                  aria-label="Filtrar categoría de vacío"
                  className="text-xs px-2.5 py-1 rounded border border-[#D6CEBE] dark:border-[#384036] bg-[#FAF8F3] dark:bg-[#1E231C]"
                >
                  <option value="TODOS">Todas las categorías</option>
                  <option value="Vacío real">Vacío real</option>
                  <option value="Vacío de información">Vacío de información</option>
                  <option value="No es vacío">No es vacío</option>
                </select>
              </div>
              <p className="text-xs text-[#44403C] dark:text-[#D6D3CD]">{data.metodoVacios.duplicaciones}</p>
              <div className="space-y-3">
                {data.metodoVacios.vacios
                  .filter((v) => gapFilter === 'TODOS' || v.categoria === gapFilter)
                  .map((v) => (
                    <div
                      key={v.categoria}
                      className="p-3.5 rounded-lg border border-[#E5DFD3] dark:border-[#2E352C] bg-[#FAF8F3] dark:bg-[#1E231C] space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">
                          {v.categoria}
                        </span>
                        <EvidenceCitationButton
                          fuenteIds={v.fuenteIds}
                          fuentes={data.fuentesOxford}
                          onJumpToSources={jumpToSources}
                        />
                      </div>
                      <ul className="list-disc pl-4 text-xs space-y-1">
                        {v.items.map((it) => (
                          <li key={it}>{it}</li>
                        ))}
                      </ul>
                      <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">{v.nota}</p>
                    </div>
                  ))}
              </div>
            </div>

            <div className="lg:col-span-6 bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                M1.7 Tres barreras estructurales y diferenciador
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {data.barrerasDiferenciador.barreras.map((b) => (
                  <div
                    key={b.numero}
                    className="p-3 rounded-lg bg-[#FDF6F6] border border-[#E8C5C5] dark:bg-[#241515] dark:border-[#4C2424] space-y-1"
                  >
                    <p className="text-xs font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                      {b.numero}. {b.titulo}
                    </p>
                    <p className="text-[11px] leading-snug">{b.descripcion}</p>
                  </div>
                ))}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                      <th className="py-2 pr-2 font-semibold">Función</th>
                      <th className="py-2 px-2 font-semibold">Quién la cubre</th>
                      <th className="py-2 pl-2 font-semibold">Polinizando</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                    {data.barrerasDiferenciador.diferenciador.map((row) => (
                      <tr key={row.funcion} className={row.quienCubre === 'Nadie' ? 'bg-[#EBF4EE] dark:bg-[#192A1E]' : ''}>
                        <td className="py-2 pr-2 font-medium">{row.funcion}</td>
                        <td className="py-2 px-2">{row.quienCubre}</td>
                        <td className="py-2 pl-2 font-medium">{row.polinizando}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* M1.8 TEORÍA DEL CAMBIO Y M1.9 SUPUESTOS / PESTEL / RIESGOS */}
      {subTab === 'm1_8_9' && (
        <div className="space-y-6">
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                M1.8 Teoría del Cambio: 3 fases y componentes C1–C5
              </h3>
              <EvidenceCitationButton
                fuenteIds={[9, 17, 21]}
                grado="B"
                fuentes={data.fuentesOxford}
                onJumpToSources={jumpToSources}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {data.teoriaCambio.fases.map((f) => (
                <div
                  key={f.fase}
                  className="p-4 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-2"
                >
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">{f.fase}</span>
                    <span className="text-xs font-mono text-[#6B4423] dark:text-[#E5B88B]">{f.horizonte}</span>
                  </div>
                  <ul className="list-disc pl-4 text-xs space-y-1">
                    {f.hitos.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.teoriaCambio.componentes.map((comp) => {
                const affectedByAssumptions = data.supuestosRiesgos.supuestos.some(
                  (s) => failedAssumptions.includes(s.id) && s.componentesAfectados.includes(comp.id)
                );
                return (
                  <div
                    key={comp.id}
                    className={`p-4 rounded-lg border space-y-1.5 transition-colors ${
                      affectedByAssumptions
                        ? 'bg-[#FDF6F6] border-[#991B1B] dark:bg-[#2F1616] dark:border-[#FCA5A5]'
                        : comp.esNucleo
                          ? 'bg-[#E8F3EB] border-[#1A4D2E] dark:bg-[#162C1E] dark:border-[#539E6E]'
                          : comp.esCondicional
                            ? 'bg-[#FEF9EC] border-[#D9A026] dark:bg-[#251F10] dark:border-[#785C19]'
                            : 'bg-white dark:bg-[#151813] border-[#E2DDD2] dark:border-[#2E352C]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold">{comp.titulo}</h4>
                      {affectedByAssumptions && (
                        <SemaphoreBadge status="se_rompe" customLabel="Afectado por supuesto" />
                      )}
                    </div>
                    <p className="text-xs text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                      {comp.descripcion}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Outputs vs Outcomes */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
              <div className="lg:col-span-5 space-y-3">
                <h4 className="text-sm font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">
                  Outputs (tangibles y contables)
                </h4>
                {data.teoriaCambio.outputs.map((o) => (
                  <div
                    key={o.descripcion}
                    className="p-3 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C]"
                  >
                    <span className="text-xl font-mono font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">
                      {o.valor}
                    </span>
                    <p className="text-xs font-medium mt-0.5">{o.descripcion}</p>
                    <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                      {o.notaMetasPendientes}
                    </p>
                  </div>
                ))}
              </div>

              <div className="lg:col-span-7 space-y-3">
                <h4 className="text-sm font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">
                  Outcomes (cambios con nivel de confianza)
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C]">
                        <th className="py-2 pr-3 font-semibold">Cambio esperado</th>
                        <th className="py-2 pl-2 font-semibold">Confianza</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                      {data.teoriaCambio.outcomes.map((out) => (
                        <tr key={out.cambio}>
                          <td className="py-2.5 pr-3">{out.cambio}</td>
                          <td className="py-2.5 pl-2 whitespace-nowrap font-mono font-medium">
                            {out.etiquetaConfianza}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="p-3 rounded-lg bg-[#F5F2EA] dark:bg-[#1E231C] text-xs space-y-1">
                  <p>
                    <strong>Impacto 5–10 años (condicionado):</strong> {data.teoriaCambio.impacto5a10Anios}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* M1.9 Supuestos Stress Panel + PESTEL + Riesgos */}
          <StressPanelShell
            titulo="Supuestos críticos S1–S6 (M1.9)"
            subtitulo="Activa fallas en los supuestos S1–S6 para resaltar arriba los componentes C1–C5 afectados y ver el Plan B correspondiente."
            semaforo={
              failedAssumptions.length === 0
                ? 'resiste'
                : failedAssumptions.includes('S6') || failedAssumptions.includes('S1')
                  ? 'se_rompe'
                  : 'se_adapta'
            }
            esSimulado={failedAssumptions.length > 0}
            explicacion={
              failedAssumptions.length === 0
                ? 'Todos los supuestos S1–S6 están vigentes en diseño.'
                : `Supuestos en falla: ${failedAssumptions.join(', ')}. Revisa los planes B activos abajo y los componentes resaltados arriba.`
            }
            formula="Mapeo directo del PDF pág. 13: cada supuesto S1–S6 se vincula a sus componentes dependientes y dispara su Plan B específico sin alterar datos base."
            onReset={onResetAssumptions}
            onExportCsv={() =>
              exportToCsv(
                'M1_9_supuestos_simulacion.csv',
                ['ID', 'Supuesto', 'Estado simulado', 'Componentes afectados', 'Plan B si falla'],
                data.supuestosRiesgos.supuestos.map((s) => [
                  s.id,
                  s.supuesto,
                  failedAssumptions.includes(s.id) ? 'FALLA SIMULADA' : 'Vigente',
                  s.componentesAfectados.join(', '),
                  s.siFalla,
                ])
              )
            }
            onExportPdf={() =>
              onPrintReport({
                titulo: 'Prueba de Estrés · Supuestos S1–S6 (M1.9)',
                modulo: 'M1. Diagnóstico',
                fecha: overviewData.corteInformacion,
                esSimulado: failedAssumptions.length > 0,
                semaforo: failedAssumptions.length === 0 ? 'resiste' : 'se_adapta',
                resumen: `Supuestos marcados como fallidos: ${failedAssumptions.length ? failedAssumptions.join(', ') : 'Ninguno'}.`,
                metricas: [
                  { etiqueta: 'Supuestos en falla', valor: `${failedAssumptions.length} / 6` },
                ],
                tabla: {
                  encabezados: ['ID', 'Supuesto', 'Estado', 'Plan B'],
                  filas: data.supuestosRiesgos.supuestos.map((s) => [
                    s.id,
                    s.supuesto,
                    failedAssumptions.includes(s.id) ? 'FALLA' : 'Vigente',
                    s.siFalla,
                  ]),
                },
              })
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.supuestosRiesgos.supuestos.map((s) => {
                const isFailed = failedAssumptions.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onToggleAssumption(s.id)}
                    className={`text-left p-3.5 rounded-lg border transition-colors ${
                      isFailed
                        ? 'bg-[#FDECEC] border-[#991B1B] dark:bg-[#311313] dark:border-[#FCA5A5]'
                        : 'bg-white dark:bg-[#151813] border-[#E2DDD2] dark:border-[#2E352C] hover:bg-[#F5F2EA]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold">{s.id}</span>
                      <SemaphoreBadge
                        status={isFailed ? 'se_rompe' : 'resiste'}
                        customLabel={isFailed ? 'Falla activada' : 'Supuesto vigente'}
                      />
                    </div>
                    <p className="text-xs font-medium mt-1.5">{s.supuesto}</p>
                    <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] mt-1">
                      <strong>Si falla:</strong> {s.siFalla}
                    </p>
                  </button>
                );
              })}
            </div>
          </StressPanelShell>

          {/* PESTEL y 8 Riesgos */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-3">
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                Factores PESTEL conectados a la Teoría
              </h3>
              <div className="space-y-2">
                {data.supuestosRiesgos.pestel.map((p) => (
                  <div
                    key={p.factor}
                    className="p-3 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] flex items-start justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-[#6B4423] dark:text-[#E5B88B]">
                        {p.factor} ({p.componente}):{' '}
                      </span>
                      <span>{p.detalle}</span>
                    </div>
                    <EvidenceCitationButton
                      fuenteIds={p.fuenteIds}
                      fuentes={data.fuentesOxford}
                      onJumpToSources={jumpToSources}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-3">
              <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                Ocho riesgos con señal temprana y Plan B
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                      <th className="py-2 pr-2 font-semibold">Riesgo</th>
                      <th className="py-2 px-2 font-semibold">Prob. / Impacto</th>
                      <th className="py-2 pl-2 font-semibold">Plan B</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                    {data.supuestosRiesgos.riesgos.map((r) => (
                      <tr key={r.riesgo}>
                        <td className="py-2 pr-2 font-medium">{r.riesgo}</td>
                        <td className="py-2 px-2 whitespace-nowrap">{r.probImpacto}</td>
                        <td className="py-2 pl-2">{r.planB}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* M1.10 INDICADORES + 10 ESCENARIOS + M1.12 OXFORD */}
      {subTab === 'm1_10_12' && (
        <div className="space-y-6">
          {/* 10 escenarios de estrés de la Teoría del Cambio */}
          <StressPanelShell
            titulo="Teoría del Cambio · 10 escenarios de estrés del PDF (M1.8–M1.10)"
            subtitulo="Activa uno o varios interruptores para verificar la lectura honesta: 8 resisten o se adaptan, 2 son los más disruptivos (E1 Sefader, E3 insumo), C2 resiste/se adapta en 9 de 10 y «sin comprador» solo rompe C5."
            semaforo={tocResult.semaforoGlobal}
            esSimulado={tocResult.isModified}
            explicacion={tocResult.explicacion}
            formula={tocResult.formula}
            onReset={onResetToc}
            onExportCsv={() =>
              exportToCsv(
                'M1_10_estres_teoria_cambio.csv',
                ['Componente', 'Resiliencia (%)', 'Semáforo'],
                tocResult.chartData.map((d) => [d.nombre, d.resiliencia, d.estado])
              )
            }
            onExportPdf={() =>
              onPrintReport({
                titulo: 'Prueba de Estrés · Teoría del Cambio (10 escenarios)',
                modulo: 'M1.10 Diagnóstico',
                fecha: overviewData.corteInformacion,
                esSimulado: tocResult.isModified,
                semaforo: tocResult.semaforoGlobal,
                resumen: tocResult.explicacion,
                formula: tocResult.formula,
                metricas: tocResult.chartData.map((d) => ({
                  etiqueta: d.nombre,
                  valor: `${d.resiliencia}% (${d.estado})`,
                })),
              })
            }
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {data.indicadoresEstres.escenariosEstres.map((sc) => {
                  const checked = activeTocScenarios.includes(sc.id);
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => onToggleTocScenario(sc.id)}
                      className={`text-left p-3 rounded-lg border transition-colors ${
                        checked
                          ? sc.categoriaPDF === 'mas_disruptivo'
                            ? 'bg-[#FDECEC] border-[#991B1B] dark:bg-[#311313] dark:border-[#FCA5A5]'
                            : 'bg-[#FEF7E0] border-[#B45309] dark:bg-[#2E250B] dark:border-[#FDE047]'
                          : 'bg-white dark:bg-[#151813] border-[#E2DDD2] dark:border-[#2E352C] hover:bg-[#F5F2EA]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold">
                          {sc.codigo} · {sc.nombre}
                        </span>
                        <span className="text-[11px] font-medium">
                          {checked ? 'Activo' : 'Inactivo'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] mt-1 leading-snug">
                        {sc.explicacion}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-5 bg-white dark:bg-[#151813] border border-[#E2DDD2] dark:border-[#2E352C] rounded-lg p-4 space-y-3">
                <h4 className="text-sm font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">
                  Resiliencia por componente (C1–C5)
                </h4>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={tocResult.chartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD3" />
                      <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                      <YAxis dataKey="nombre" type="category" width={135} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val) => `${val ?? 0} %`} />
                      <Bar dataKey="resiliencia" radius={[0, 4, 4, 0]}>
                        {tocResult.chartData.map((entry) => (
                          <Cell
                            key={entry.componente}
                            fill={
                              entry.estado === 'resiste'
                                ? '#15803D'
                                : entry.estado === 'se_adapta'
                                  ? '#D97706'
                                  : '#B91C1C'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
                  {data.indicadoresEstres.lecturaHonesta}
                </p>
              </div>
            </div>
          </StressPanelShell>

          {/* M1.10 Indicadores + Simulador de Línea Base */}
          <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                  M1.10 Indicadores KPI-E01…E08 y Simulador de Línea Base (escenario de prueba)
                </h3>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  {data.indicadoresEstres.reglaLineaBase}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setKpiTestValues({})}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Limpiar pruebas</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                    <th className="py-2 pr-2 font-semibold">KPI</th>
                    <th className="py-2 px-2 font-semibold">Indicador</th>
                    <th className="py-2 px-2 font-semibold">Ritmo</th>
                    <th className="py-2 px-2 font-semibold">Meta oficial</th>
                    <th className="py-2 px-2 font-semibold">Valor de prueba (no guardado)</th>
                    <th className="py-2 pl-2 font-semibold">Semáforo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
                  {data.indicadoresEstres.kpis.map((kpi) => {
                    const testVal = kpiTestValues[kpi.clave] ?? '';
                    const num = Number(testVal);
                    const hasVal = testVal.trim() !== '';
                    const simStatus = !hasVal
                      ? 'rojo'
                      : testVal.toLowerCase() === 'sí' || testVal.toLowerCase() === 'si' || num >= 80
                        ? 'verde'
                        : num >= 40
                          ? 'ambar'
                          : 'rojo';
                    return (
                      <tr key={kpi.clave}>
                        <td className="py-2 pr-2 font-mono font-semibold">{kpi.clave}</td>
                        <td className="py-2 px-2">{kpi.indicador}</td>
                        <td className="py-2 px-2 whitespace-nowrap">{kpi.ritmo}</td>
                        <td className="py-2 px-2 font-medium text-[#6B4423] dark:text-[#E5B88B]">
                          {kpi.meta}
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={testVal}
                            onChange={(e) =>
                              setKpiTestValues({ ...kpiTestValues, [kpi.clave]: e.target.value })
                            }
                            placeholder="Ej. 85 o Sí (prueba)"
                            className="w-36 px-2 py-1 text-xs rounded border border-[#D6CEBE] dark:border-[#384036] bg-[#FAF8F3] dark:bg-[#151813]"
                          />
                        </td>
                        <td className="py-2 pl-2">
                          <SemaphoreBadge
                            status={simStatus}
                            customLabel={
                              !hasVal
                                ? 'Rojo · Sin línea base'
                                : `Prueba · ${simStatus === 'verde' ? 'Verde' : simStatus === 'ambar' ? 'Ámbar' : 'Rojo'}`
                            }
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* M1.12 Fuentes Oxford */}
          <section
            id="fuentes-oxford-anchor"
            className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                  M1.12 Índice de fuentes en formato Oxford (22 referencias)
                </h3>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  Cada gráfico y tabla enlaza con estas referencias verificadas.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-stone-400" />
                  <input
                    type="text"
                    value={sourceSearch}
                    onChange={(e) => setSourceSearch(e.target.value)}
                    placeholder="Buscar autor, año o sección..."
                    className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-[#FAF8F3] dark:bg-[#1E231C]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    exportToCsv(
                      'M1_12_fuentes_oxford.csv',
                      ['ID', 'Cita Oxford', 'Secciones'],
                      filteredSources.map((s) => [s.id, s.citaOxford, s.secciones.join(' · ')])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
              </div>
            </div>

            <ol className="space-y-2.5 text-xs">
              {filteredSources.map((f) => (
                <li
                  key={f.id}
                  className="p-3 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="leading-relaxed">
                    <span className="font-mono font-semibold text-[#6B4423] dark:text-[#E5B88B] mr-2">
                      [{f.id}]
                    </span>
                    <span>{f.citaOxford}</span>
                  </div>
                  <span className="text-[11px] font-mono text-[#1A4D2E] dark:text-[#86EFAC] shrink-0">
                    {f.secciones.join(' · ')}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </div>
  );
}
