import React, { Suspense, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Compass,
  Menu,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import m0Json from './data/m0_overview.json';
import m1Json from './data/m1_diagnostico.json';
import type {
  M1DiagnosticoData,
  M2PlaneacionData,
  M3ProcuracionData,
  ModuleId,
  ModuleResilienceSummary,
  OverviewData,
} from './types/dashboard';
import { formatMxn, type PrintableReportData } from './utils/exportUtils';
import {
  calculateCalendarStress,
  calculateFinancingStress,
  calculateFunnelStress,
  calculatePoaStress,
  calculatePopulationStress,
  DEFAULT_FINANCING_INPUT,
  DEFAULT_FUNNEL_INPUT,
  DEFAULT_POA_INPUT,
  DEFAULT_POPULATION_INPUT,
  evaluateTocStress,
  type FinancingStressInput,
  type FunnelStressInput,
  type PoaStressInput,
  type PopulationStressInput,
} from './utils/stressEngine';

const Module0Overview = React.lazy(() => import('./components/modules/Module0Overview'));
const Module1Diagnostico = React.lazy(() => import('./components/modules/Module1Diagnostico'));
const Module2Planeacion = React.lazy(() => import('./components/modules/Module2Planeacion'));
const Module3Procuracion = React.lazy(() => import('./components/modules/Module3Procuracion'));
const ResilienceSummaryView = React.lazy(() => import('./components/modules/ResilienceSummaryView'));

const overviewData = m0Json as OverviewData;
const diagnosticoData = m1Json as M1DiagnosticoData;

function ModuleLoaderFallback() {
  return (
    <div className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-8 space-y-4 animate-pulse">
      <div className="h-6 w-64 bg-[#EAE5D9] dark:bg-[#262C24] rounded" />
      <div className="h-4 w-96 bg-[#EFECE4] dark:bg-[#222720] rounded" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
        <div className="h-28 bg-[#F5F2EA] dark:bg-[#1E231C] rounded-lg" />
        <div className="h-28 bg-[#F5F2EA] dark:bg-[#1E231C] rounded-lg" />
        <div className="h-28 bg-[#F5F2EA] dark:bg-[#1E231C] rounded-lg" />
      </div>
    </div>
  );
}

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>('m0');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  // Carga diferida de JSON pesados por módulo
  const [m2Data, setM2Data] = useState<M2PlaneacionData | null>(null);
  const [m3Data, setM3Data] = useState<M3ProcuracionData | null>(null);

  useEffect(() => {
    if (activeModule === 'm2' && !m2Data) {
      import('./data/m2_planeacion.json').then((mod) =>
        setM2Data(mod.default as M2PlaneacionData)
      );
    }
    if (activeModule === 'm3' && !m3Data) {
      import('./data/m3_procuracion.json').then((mod) =>
        setM3Data(mod.default as M3ProcuracionData)
      );
    }
  }, [activeModule, m2Data, m3Data]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Estado del motor de pruebas de estrés por módulo (en memoria, independiente y reversible)
  const [financingInput, setFinancingInput] = useState<FinancingStressInput>(DEFAULT_FINANCING_INPUT);
  const [popInput, setPopInput] = useState<PopulationStressInput>(DEFAULT_POPULATION_INPUT);
  const [activeTocScenarios, setActiveTocScenarios] = useState<string[]>([]);
  const [failedAssumptions, setFailedAssumptions] = useState<string[]>([]);
  const [poaInput, setPoaInput] = useState<PoaStressInput>(DEFAULT_POA_INPUT);
  const [retrasoSemanas, setRetrasoSemanas] = useState<number>(0);
  const [funnelInput, setFunnelInput] = useState<FunnelStressInput>(DEFAULT_FUNNEL_INPUT);

  // Reporte imprimible en PDF sin window.open
  const [printReport, setPrintReport] = useState<PrintableReportData | null>(null);

  const handlePrintReport = (report: PrintableReportData) => {
    setPrintReport(report);
    setTimeout(() => {
      window.print();
    }, 120);
  };

  const financingResult = useMemo(() => calculateFinancingStress(financingInput), [financingInput]);
  const popResult = useMemo(() => calculatePopulationStress(popInput), [popInput]);
  const tocResult = useMemo(
    () => evaluateTocStress(activeTocScenarios, diagnosticoData.indicadoresEstres.escenariosEstres),
    [activeTocScenarios]
  );
  const poaResult = useMemo(() => calculatePoaStress(poaInput), [poaInput]);
  const calResult = useMemo(() => calculateCalendarStress(retrasoSemanas), [retrasoSemanas]);
  const funnelResult = useMemo(() => calculateFunnelStress(funnelInput), [funnelInput]);

  const anySimulated =
    financingResult.isModified ||
    popResult.isModified ||
    tocResult.isModified ||
    failedAssumptions.length > 0 ||
    poaResult.isModified ||
    calResult.isModified ||
    funnelResult.isModified;

  const resetAllScenarios = () => {
    setFinancingInput(DEFAULT_FINANCING_INPUT);
    setPopInput(DEFAULT_POPULATION_INPUT);
    setActiveTocScenarios([]);
    setFailedAssumptions([]);
    setPoaInput(DEFAULT_POA_INPUT);
    setRetrasoSemanas(0);
    setFunnelInput(DEFAULT_FUNNEL_INPUT);
  };

  const resilienceSummaries: ModuleResilienceSummary[] = useMemo(
    () => [
      {
        moduleId: 'm0',
        modulo: 'M0 / M1.11 Financiamiento',
        escenario: financingInput.soloMip
          ? 'Solo subvención MIP ($1,348,420)'
          : financingInput.quitarDobleConteo
            ? 'Sin doble conteo $395,125'
            : financingResult.isModified
              ? 'Confirmación ajustada por fuente'
              : 'Plan base (88.9 % / $0 recibido)',
        resultado: `Cobertura ${financingResult.porcentajeTotal}% (${formatMxn(financingResult.confirmadoTotal)}) · Brecha ${formatMxn(financingResult.brechaTotal)}`,
        semaforo: financingResult.semaforoGlobal,
        esSimulado: financingResult.isModified,
      },
      {
        moduleId: 'm1',
        modulo: 'M1.2–1.3 Población y Territorio',
        escenario: popResult.isModified
          ? `${popInput.apicultores} apic. · ${popInput.colmenasPorApicultor} colm/apic.`
          : 'Rango base (188 apic. · 40,000 ha)',
        resultado: `${popResult.colmenasEstimadas.toLocaleString('es-MX')} colmenas est. · ${popResult.haPorApicultor} ha/apicultor (${popResult.etiquetaSuperficie})`,
        semaforo: popResult.semaforo,
        esSimulado: popResult.isModified,
      },
      {
        moduleId: 'm1',
        modulo: 'M1.8–1.10 Teoría del Cambio',
        escenario:
          activeTocScenarios.length > 0
            ? `${activeTocScenarios.length} escenario(s) activo(s)`
            : 'Estado nominal de diseño',
        resultado: tocResult.explicacion,
        semaforo: tocResult.semaforoGlobal,
        esSimulado: tocResult.isModified,
      },
      {
        moduleId: 'm1',
        modulo: 'M1.9 Supuestos S1–S6',
        escenario:
          failedAssumptions.length > 0
            ? `Falla en: ${failedAssumptions.join(', ')}`
            : '6 supuestos vigentes',
        resultado:
          failedAssumptions.length > 0
            ? 'Componentes dependientes resaltados con Plan B activo.'
            : 'Sin fallas simuladas; planes B documentados.',
        semaforo:
          failedAssumptions.length === 0
            ? 'resiste'
            : failedAssumptions.includes('S6') || failedAssumptions.includes('S1')
              ? 'se_rompe'
              : 'se_adapta',
        esSimulado: failedAssumptions.length > 0,
      },
      {
        moduleId: 'm2',
        modulo: 'M2.7 POA y Presupuesto',
        escenario: poaResult.isModified
          ? `Recortes: A1 ${poaInput.recorteAnio1Pct}% · A2 ${poaInput.recorteAnio2Pct}% · A3 ${poaInput.recorteAnio3Pct}%`
          : 'Presupuesto POA sin recortes',
        resultado: `Disponible total: ${formatMxn(poaResult.totalDisp)} (Núcleo C1+C2 protegido)`,
        semaforo: poaResult.semaforo,
        esSimulado: poaResult.isModified,
      },
      {
        moduleId: 'm3',
        modulo: 'M3.1 Calendario del Donante',
        escenario:
          retrasoSemanas > 0
            ? `Retraso simulado de ${retrasoSemanas} semanas`
            : 'Corte real 3 dic 2026 (0 sem retraso)',
        resultado: `${calResult.vencidos} entregable(s) fuera de plazo · CFH nota 22 dic 2026`,
        semaforo: calResult.semaforo,
        esSimulado: calResult.isModified,
      },
      {
        moduleId: 'm3',
        modulo: 'M3.3–3.4 Embudo y Personas (HIPÓTESIS)',
        escenario: funnelResult.isModified
          ? `Conv. ${funnelInput.convPrimeraDonacionPct}% · Ret. ${funnelInput.retencionSegundaPct}%`
          : 'Parámetros hipótesis por defecto',
        resultado: `Ingreso hipotético ${formatMxn(funnelResult.ingresoProyectadoHipotesis)} (${funnelResult.coberturaBrechaPct}% de brecha $394,286). No medido.`,
        semaforo: funnelResult.semaforo,
        esSimulado: funnelResult.isModified,
      },
    ],
    [
      financingInput,
      financingResult,
      popInput,
      popResult,
      activeTocScenarios,
      tocResult,
      failedAssumptions,
      poaInput,
      poaResult,
      retrasoSemanas,
      calResult,
      funnelInput,
      funnelResult,
    ]
  );

  const navItems: { id: ModuleId; codigo: string; label: string; icon: React.ReactNode }[] = [

  { id: 'm0', codigo: 'M0', label: 'Portada y Vision General', icon: <Compass className='w-4 h-4' /> },    
      { id: 'm1', codigo: 'A', label: 'A) Identificar el problema y Teoría del Cambio', icon: <BookOpen className='w-4 h-4' /> },
          { id: 'm2', codigo: 'B', label: 'B) Gobernanza y Desarrollo Institucional - 2. PLANEACIÓN ESTRATÉGICA / 3. PLANEACIÓN OPERATIVA ANUAL / 4. GOBERNANZA', icon: <ShieldCheck className='w-4 h-4' /> },
        { id: 'm3', codigo: 'B', label: 'Presupuestos: buyer persona, ruta del donante y plan de procuración', icon: <Wallet className='w-4 h-4' /> },
    { id: 'resiliencia', codigo: 'MR', label: 'Resumen de Resiliencia', icon: <Activity className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8F6F0] text-[#1C1917] dark:bg-[#121411] dark:text-[#F2EFE9]">
      {/* Navegación lateral (Desktop) */}
      <aside
        aria-label="Navegación principal"
        className="no-print lg:w-68 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-[#FAF8F2] dark:bg-[#161914] border-b lg:border-b-0 lg:border-r border-[#DFD8CA] dark:border-[#2C332B] flex flex-col justify-between"
      >
        <div className="p-5 space-y-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-mono text-[#6B4423] dark:text-[#E5B88B]">
                Oriente del Istmo · 2026–2028
              </p>
              <h1 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF] leading-tight">
                Polinizando Oaxaca A.C.
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Abrir o cerrar menú"
              className="lg:hidden p-2 rounded-lg border border-[#D6CEBE] dark:border-[#343B32]"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>

          <nav className={`${mobileMenuOpen ? 'block' : 'hidden'} lg:block space-y-1.5`}>
            {navItems.map((item) => {
              const active = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveModule(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium rounded-lg text-left transition-colors ${
                    active
                      ? 'bg-[#1A4D2E] text-white'
                      : 'text-[#44403C] dark:text-[#D6D3CD] hover:bg-[#EFECE3] dark:hover:bg-[#222720]'
                  }`}
                >
                  {item.icon}
                  <span className="font-mono text-[11px] opacity-80">{item.codigo}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-5 border-t border-[#E5DFD3] dark:border-[#2C332B] space-y-3 text-xs">
          <div className="space-y-1">
            <p className="text-[#57534E] dark:text-[#A8A29E]">Corte del informe</p>
            <p className="font-mono font-medium">3 de diciembre de 2026</p>
          </div>
          <div className="space-y-1">
            <p className="text-[#57534E] dark:text-[#A8A29E]">Recibido real a la fecha</p>
            <p className="font-mono font-semibold text-[#991B1B] dark:text-[#FCA5A5]">$0 MXN</p>
          </div>
        </div>
      </aside>

      {/* Área principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar limpio de 3 zonas */}
        <header className="no-print sticky top-0 z-30 bg-[#F8F6F0]/95 dark:bg-[#121411]/95 backdrop-blur border-b border-[#DFD8CA] dark:border-[#2C332B] px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#57534E] dark:text-[#A8A29E] truncate">
            <BarChart3 className="w-4 h-4 text-[#1A4D2E] dark:text-[#86EFAC] shrink-0" />
            <span className="truncate font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              {navItems.find((n) => n.id === activeModule)?.label}
            </span>
            {anySimulated && (
              <span className="hidden sm:inline font-mono text-[#854D0E] dark:text-[#FDE047]">
                · Simulación activa
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {anySimulated && (
              <button
                type="button"
                onClick={resetAllScenarios}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#6B4423] text-white hover:bg-[#55361B] whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restablecer todo</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D6CEBE] dark:border-[#343B32] bg-white dark:bg-[#1B1F1A] hover:bg-[#F1EDE3] dark:hover:bg-[#252B23] whitespace-nowrap"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{darkMode ? 'Modo claro' : 'Modo oscuro'}</span>
            </button>
          </div>
        </header>

        <main className="no-print flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Suspense fallback={<ModuleLoaderFallback />}>
            {activeModule === 'm0' && (
              <Module0Overview
                data={overviewData}
                fuentes={diagnosticoData.fuentesOxford}
                financingInput={financingInput}
                onChangeFinancingInput={setFinancingInput}
                financingResult={financingResult}
                onResetFinancing={() => setFinancingInput(DEFAULT_FINANCING_INPUT)}
                onPrintReport={handlePrintReport}
                onNavigateModule={(id) => setActiveModule(id)}
              />
            )}

            {activeModule === 'm1' && (
              <Module1Diagnostico
                data={diagnosticoData}
                overviewData={overviewData}
                popInput={popInput}
                onChangePopInput={setPopInput}
                onResetPop={() => setPopInput(DEFAULT_POPULATION_INPUT)}
                activeTocScenarios={activeTocScenarios}
                onToggleTocScenario={(id) =>
                  setActiveTocScenarios((prev) =>
                    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                  )
                }
                onResetToc={() => setActiveTocScenarios([])}
                failedAssumptions={failedAssumptions}
                onToggleAssumption={(id) =>
                  setFailedAssumptions((prev) =>
                    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                  )
                }
                onResetAssumptions={() => setFailedAssumptions([])}
                onPrintReport={handlePrintReport}
              />
            )}

            {activeModule === 'm2' &&
              (m2Data ? (
                <Module2Planeacion
                  data={m2Data}
                  overviewData={overviewData}
                  fuentes={diagnosticoData.fuentesOxford}
                  poaInput={poaInput}
                  onChangePoaInput={setPoaInput}
                  onResetPoa={() => setPoaInput(DEFAULT_POA_INPUT)}
                  onPrintReport={handlePrintReport}
                />
              ) : (
                <ModuleLoaderFallback />
              ))}

            {activeModule === 'm3' &&
              (m3Data ? (
                <Module3Procuracion
                  data={m3Data}
                  overviewData={overviewData}
                  fuentes={diagnosticoData.fuentesOxford}
                  retrasoSemanas={retrasoSemanas}
                  onChangeRetrasoSemanas={setRetrasoSemanas}
                  onResetCalendar={() => setRetrasoSemanas(0)}
                  funnelInput={funnelInput}
                  onChangeFunnelInput={setFunnelInput}
                  onResetFunnel={() => setFunnelInput(DEFAULT_FUNNEL_INPUT)}
                  onPrintReport={handlePrintReport}
                />
              ) : (
                <ModuleLoaderFallback />
              ))}

            {activeModule === 'resiliencia' && (
              <ResilienceSummaryView
                summaries={resilienceSummaries}
                onResetAll={resetAllScenarios}
                onNavigate={(id) => setActiveModule(id)}
                onPrintReport={handlePrintReport}
                corteInformacion={overviewData.corteInformacion}
              />
            )}
          </Suspense>
        </main>
      </div>

      {/* Hoja imprimible para Exportar PDF sin usar window.open */}
      {printReport && (
        <div className="hidden print:block p-8 text-black bg-white space-y-4">
          <div className="border-b-2 border-[#1A4D2E] pb-3">
            <p className="text-xs uppercase tracking-wider text-stone-600">
              Polinizando Oaxaca A.C. · {printReport.modulo} · Corte {printReport.fecha}
            </p>
            <h1 className="text-2xl font-serif font-bold text-[#1A4D2E] mt-1">
              {printReport.titulo}
            </h1>
            <p className="text-xs mt-1 font-semibold">
              Estado: {printReport.esSimulado ? 'ESCENARIO SIMULADO (no modifica datos base)' : 'DATOS BASE DEL INFORME'}
              {printReport.semaforo ? ` · Semáforo: ${printReport.semaforo}` : ''}
            </p>
          </div>
          <p className="text-sm leading-relaxed">{printReport.resumen}</p>
          {printReport.formula && (
            <div className="p-3 border border-stone-300 bg-stone-50 font-mono text-xs">
              Fórmula: {printReport.formula}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            {printReport.metricas.map((m) => (
              <div key={m.etiqueta} className="p-2.5 border border-stone-300">
                <p className="text-xs text-stone-600">{m.etiqueta}</p>
                <p className="text-base font-mono font-bold">{m.valor}</p>
              </div>
            ))}
          </div>
          {printReport.tabla && (
            <table className="w-full text-left border-collapse text-xs mt-4">
              <thead>
                <tr className="border-b border-black">
                  {printReport.tabla.encabezados.map((h) => (
                    <th key={h} className="py-1.5 pr-2 font-bold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {printReport.tabla.filas.map((fila, i) => (
                  <tr key={i} className="border-b border-stone-200">
                    {fila.map((cel, j) => (
                      <td key={j} className="py-1.5 pr-2">{cel}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
