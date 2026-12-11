import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Download,
  Lock,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import type { ModuleId, ModuleResilienceSummary } from '../../types/dashboard';
import { exportToCsv, formatMxn, type PrintableReportData } from '../../utils/exportUtils';
import {
  CONSOLE_EXPENSE_TARGETS,
  CONSOLE_INCOME_TARGETS,
  CONSOLE_SOURCE_STATUS_TABLE,
  DEFAULT_LEVERS_CONFIG,
  DEFAULT_SHOCK_CONFIG,
  calculateStressConsole,
  type ConsoleLeversConfig,
  type ConsoleShockConfig,
  type ConsoleTargetLineId,
  type ExpenseTargetId,
  type ShockDimension,
  type ShockOperation,
  type ShockUnit,
} from '../../utils/stressEngine';
import { SemaphoreBadge } from '../ui/SharedUI';

interface ResilienceSummaryProps {
  summaries: ModuleResilienceSummary[];
  onResetAll: () => void;
  onNavigate: (id: ModuleId) => void;
  onPrintReport: (report: PrintableReportData) => void;
  corteInformacion: string;
}

const OPERATION_OPTIONS: {
  value: ShockOperation;
  label: string;
  dimension: ShockDimension;
  dimensionLabel: string;
}[] = [
  { value: 'ninguno', label: 'Sin choque (situación original)', dimension: 'ninguno', dimensionLabel: 'Sin cambio' },
  {
    value: 'reducir_ingreso',
    label: 'Reducir / eliminar ingreso o financiador',
    dimension: 'ingreso',
    dimensionLabel: 'Ingreso',
  },
  {
    value: 'retrasar_ingreso',
    label: 'Retrasar ingreso N meses',
    dimension: 'tiempo',
    dimensionLabel: 'Tiempo',
  },
  {
    value: 'aumentar_gasto',
    label: 'Aumentar gasto (% o monto mensual)',
    dimension: 'gasto',
    dimensionLabel: 'Gasto',
  },
  {
    value: 'gasto_extraordinario',
    label: 'Gasto extraordinario único en un mes',
    dimension: 'gasto',
    dimensionLabel: 'Gasto',
  },
  {
    value: 'aumentar_demanda',
    label: 'Aumentar demanda de beneficiarios / casos (%)',
    dimension: 'demanda',
    dimensionLabel: 'Demanda de atención',
  },
];

function isIncomeOperation(op: ShockOperation): boolean {
  return op === 'reducir_ingreso' || op === 'retrasar_ingreso';
}

function getDefaultLineForOperation(op: ShockOperation): ConsoleTargetLineId {
  if (isIncomeOperation(op)) return 'whitley_a1';
  if (op === 'aumentar_demanda') return 'nucleo_campo';
  return 'plan_total';
}

function getDefaultUnitForOperation(op: ShockOperation): ShockUnit {
  if (op === 'retrasar_ingreso') return 'meses';
  if (op === 'gasto_extraordinario') return 'mxn';
  return 'pct';
}

function formatMesCorto(mes: number | null): string {
  return mes === null ? 'Sin mes crítico' : `Mes ${mes}`;
}

interface ShockEditorProps {
  title: string;
  shock: ConsoleShockConfig;
  onChange: (next: ConsoleShockConfig) => void;
}

function ShockEditorCard({ title, shock, onChange }: ShockEditorProps) {
  const opMeta = OPERATION_OPTIONS.find((o) => o.value === shock.operacion) ?? OPERATION_OPTIONS[0];
  const incomeMode = isIncomeOperation(shock.operacion);
  const isActive = shock.operacion !== 'ninguno';

  const handleOperationChange = (op: ShockOperation) => {
    const meta = OPERATION_OPTIONS.find((o) => o.value === op) ?? OPERATION_OPTIONS[0];
    const nextLine =
      op === 'ninguno'
        ? shock.lineaObjetivo
        : isIncomeOperation(op) === isIncomeOperation(shock.operacion) && shock.operacion !== 'ninguno'
          ? shock.lineaObjetivo
          : getDefaultLineForOperation(op);
    const nextUnit = getDefaultUnitForOperation(op);

    onChange({
      ...shock,
      operacion: op,
      dimension: meta.dimension,
      lineaObjetivo: nextLine,
      unidad: nextUnit,
      monto: op === 'ninguno' ? 0 : shock.monto,
      permanente: op === 'gasto_extraordinario' ? false : shock.permanente,
      duracionMeses: op === 'gasto_extraordinario' ? 1 : shock.duracionMeses,
    });
  };

  const handleDimensionChange = (dim: ShockDimension) => {
    if (dim === 'ninguno') {
      handleOperationChange('ninguno');
      return;
    }
    if (dim === 'ingreso') handleOperationChange('reducir_ingreso');
    else if (dim === 'tiempo') handleOperationChange('retrasar_ingreso');
    else if (dim === 'demanda') handleOperationChange('aumentar_demanda');
    else handleOperationChange('aumentar_gasto');
  };

  return (
    <div className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2 border-b border-[#EFECE4] dark:border-[#262C24] pb-2.5">
        <div>
          <h3 className="text-sm font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">{title}</h3>
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
            {isActive ? `Activo · Qué se mueve: ${opMeta.dimensionLabel}` : 'Inactivo (en cero)'}
          </p>
        </div>
        {isActive && (
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_SHOCK_CONFIG })}
            className="text-xs font-medium text-[#6B4423] dark:text-[#E5B88B] hover:underline"
          >
            Limpiar
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <label className="space-y-1 sm:col-span-2">
          <span className="font-medium text-[#44403C] dark:text-[#D6D3CD]">Tipo de operación</span>
          <select
            value={shock.operacion}
            onChange={(e) => handleOperationChange(e.target.value as ShockOperation)}
            className="w-full rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-[#FAF8F3] dark:bg-[#1E231C] px-2.5 py-2 text-xs text-[#1C1917] dark:text-[#F5F2EB]"
          >
            {OPERATION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="font-medium text-[#44403C] dark:text-[#D6D3CD]">Qué se mueve</span>
          <select
            value={shock.dimension}
            onChange={(e) => handleDimensionChange(e.target.value as ShockDimension)}
            className="w-full rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-[#FAF8F3] dark:bg-[#1E231C] px-2.5 py-2 text-xs text-[#1C1917] dark:text-[#F5F2EB]"
          >
            <option value="ninguno">Sin cambio</option>
            <option value="ingreso">Ingreso</option>
            <option value="tiempo">Tiempo (retraso de ingreso)</option>
            <option value="gasto">Gasto</option>
            <option value="demanda">Demanda de atención</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="font-medium text-[#44403C] dark:text-[#D6D3CD]">Unidad</span>
          {shock.operacion === 'retrasar_ingreso' ? (
            <input
              type="text"
              readOnly
              value="Meses de retraso"
              className="w-full rounded-lg border border-[#E5DFD3] dark:border-[#2E352C] bg-[#F2EFE7] dark:bg-[#151814] px-2.5 py-2 text-xs text-[#57534E] dark:text-[#A8A29E]"
            />
          ) : shock.operacion === 'aumentar_demanda' ? (
            <input
              type="text"
              readOnly
              value="% sobre demanda / campo"
              className="w-full rounded-lg border border-[#E5DFD3] dark:border-[#2E352C] bg-[#F2EFE7] dark:bg-[#151814] px-2.5 py-2 text-xs text-[#57534E] dark:text-[#A8A29E]"
            />
          ) : (
            <select
              value={shock.unidad}
              disabled={!isActive}
              onChange={(e) => onChange({ ...shock, unidad: e.target.value as ShockUnit })}
              className="w-full rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-[#FAF8F3] dark:bg-[#1E231C] px-2.5 py-2 text-xs text-[#1C1917] dark:text-[#F5F2EB] disabled:opacity-50"
            >
              <option value="pct">Porcentaje (%)</option>
              <option value="mxn">Pesos ($ MXN)</option>
            </select>
          )}
        </label>

        <label className="space-y-1 sm:col-span-2">
          <span className="font-medium text-[#44403C] dark:text-[#D6D3CD]">
            Línea real a la que pega
          </span>
          <select
            value={shock.lineaObjetivo}
            disabled={!isActive}
            onChange={(e) =>
              onChange({ ...shock, lineaObjetivo: e.target.value as ConsoleTargetLineId })
            }
            className="w-full rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-[#FAF8F3] dark:bg-[#1E231C] px-2.5 py-2 text-xs text-[#1C1917] dark:text-[#F5F2EB] disabled:opacity-50"
          >
            {incomeMode
              ? CONSOLE_INCOME_TARGETS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))
              : CONSOLE_EXPENSE_TARGETS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="font-medium text-[#44403C] dark:text-[#D6D3CD]">
            {shock.operacion === 'retrasar_ingreso'
              ? 'Meses de retraso'
              : shock.unidad === 'pct'
                ? 'Magnitud (%)'
                : shock.operacion === 'gasto_extraordinario'
                  ? 'Monto único ($ MXN)'
                  : shock.operacion === 'aumentar_gasto'
                    ? 'Aumento mensual ($ MXN/mes)'
                    : 'Reducción ($ MXN)'}
          </span>
          <input
            type="number"
            min={0}
            max={
              shock.operacion === 'retrasar_ingreso'
                ? 36
                : shock.operacion === 'reducir_ingreso' && shock.unidad === 'pct'
                  ? 100
                  : shock.unidad === 'pct'
                    ? 500
                    : 5000000
            }
            step={shock.unidad === 'mxn' ? 5000 : 1}
            disabled={!isActive}
            value={shock.monto}
            onChange={(e) =>
              onChange({
                ...shock,
                monto: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className="w-full rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-[#FAF8F3] dark:bg-[#1E231C] px-2.5 py-2 font-mono tabular-nums text-xs text-[#1C1917] dark:text-[#F5F2EB] disabled:opacity-50"
          />
        </label>

        <label className="space-y-1">
          <span className="font-medium text-[#44403C] dark:text-[#D6D3CD]">
            {shock.operacion === 'gasto_extraordinario' ? 'En qué mes ocurre (1–36)' : 'Desde qué mes (1–36)'}
          </span>
          <input
            type="number"
            min={1}
            max={36}
            disabled={!isActive}
            value={shock.mesInicio}
            onChange={(e) =>
              onChange({
                ...shock,
                mesInicio: Math.min(36, Math.max(1, Math.round(Number(e.target.value) || 1))),
              })
            }
            className="w-full rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-[#FAF8F3] dark:bg-[#1E231C] px-2.5 py-2 font-mono tabular-nums text-xs text-[#1C1917] dark:text-[#F5F2EB] disabled:opacity-50"
          />
        </label>

        {shock.operacion !== 'gasto_extraordinario' && (
          <>
            <label className="space-y-1">
              <span className="font-medium text-[#44403C] dark:text-[#D6D3CD]">
                Duración (meses)
              </span>
              <input
                type="number"
                min={1}
                max={36}
                disabled={!isActive || shock.permanente}
                value={shock.permanente ? 36 - shock.mesInicio + 1 : shock.duracionMeses}
                onChange={(e) =>
                  onChange({
                    ...shock,
                    duracionMeses: Math.min(36, Math.max(1, Math.round(Number(e.target.value) || 1))),
                  })
                }
                className="w-full rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-[#FAF8F3] dark:bg-[#1E231C] px-2.5 py-2 font-mono tabular-nums text-xs text-[#1C1917] dark:text-[#F5F2EB] disabled:opacity-50"
              />
            </label>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  disabled={!isActive}
                  checked={shock.permanente}
                  onChange={(e) => onChange({ ...shock, permanente: e.target.checked })}
                  className="rounded border-[#D6CEBE] text-[#1A4D2E] focus:ring-[#1A4D2E]"
                />
                <span className="text-xs font-medium text-[#44403C] dark:text-[#D6D3CD]">
                  Permanente (hasta mes 36)
                </span>
              </label>
            </div>
          </>
        )}
      </div>

      {shock.operacion === 'aumentar_demanda' && (
        <p className="text-[11px] leading-relaxed text-[#6B4423] dark:text-[#E5B88B] bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] rounded-lg px-2.5 py-2">
          Supuesto: el incremento % de demanda se traduce en gasto de campo proporcional al núcleo
          de ese año (Año 1 $112,460 · Año 2 $336,934 · Año 3 $141,753) en los meses activos.
        </p>
      )}
    </div>
  );
}

export default function ResilienceSummaryView({
  summaries,
  onResetAll,
  onNavigate,
  onPrintReport,
  corteInformacion,
}: ResilienceSummaryProps) {
  const [shock1, setShock1] = useState<ConsoleShockConfig>(() => ({ ...DEFAULT_SHOCK_CONFIG }));
  const [shock2, setShock2] = useState<ConsoleShockConfig>(() => ({ ...DEFAULT_SHOCK_CONFIG }));
  const [levers, setLevers] = useState<ConsoleLeversConfig>(() => ({ ...DEFAULT_LEVERS_CONFIG }));

  const result = useMemo(
    () => calculateStressConsole(shock1, shock2, levers),
    [shock1, shock2, levers]
  );

  const handleResetConsole = () => {
    setShock1({ ...DEFAULT_SHOCK_CONFIG });
    setShock2({ ...DEFAULT_SHOCK_CONFIG });
    setLevers({ ...DEFAULT_LEVERS_CONFIG });
  };

  const anyOtherSimulated = summaries.some((s) => s.esSimulado);
  const nonCoreTargets = CONSOLE_EXPENSE_TARGETS.filter((t) => t.grupo !== 'Núcleo de campo');
  const nucleoTargets = CONSOLE_EXPENSE_TARGETS.filter((t) => t.grupo === 'Núcleo de campo');

  const semaforoBoxClass =
    result.semaforoNuevo === 'resiste'
      ? 'bg-[#E8F3EB] border-[#B7DBC2] dark:bg-[#162C1E] dark:border-[#265134]'
      : result.semaforoNuevo === 'se_adapta'
        ? 'bg-[#FEF7E0] border-[#F3DC8D] dark:bg-[#2E250B] dark:border-[#5C4813]'
        : 'bg-[#FDECEC] border-[#F5BDBD] dark:bg-[#311313] dark:border-[#662626]';

  return (
    <div className="space-y-6">
      {/* Encabezado de Consola + Acciones */}
      <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#6B4423] dark:text-[#E5B88B] font-medium">
              Polinizando Oaxaca A.C. · Simulador financiero a 36 meses ({corteInformacion})
            </p>
            <h2 className="text-2xl font-semibold text-[#1A4D2E] dark:text-[#D9F2DF] mt-0.5">
              Consola de estrés configurable
            </h2>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1 max-w-3xl leading-relaxed">
              Combina hasta dos choques simultáneos y activa palancas de respuesta en tiempo real
              sobre las cifras reales del plan 2026–2028 ($3,539,944 requerido · $3,145,658 en plan ·
              $394,286 brecha · $0 recibido real).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                exportToCsv(
                  'consola_estres_36_meses_polinizando_oaxaca.csv',
                  [
                    'Mes',
                    'Año',
                    'Ingreso Original (MXN)',
                    'Ingreso Escenario (MXN)',
                    'Gasto Original (MXN)',
                    'Gasto Escenario (MXN)',
                    'Saldo Acum. Original (MXN)',
                    'Saldo Acum. Escenario (MXN)',
                  ],
                  result.flujoMensual.map((r) => [
                    r.mes,
                    `Año ${r.anio}`,
                    r.ingresoOriginal,
                    r.ingresoEscenario,
                    r.gastoOriginal,
                    r.gastoEscenario,
                    r.saldoAcumOriginal,
                    r.saldoAcumEscenario,
                  ])
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg hover:bg-[#FAF8F3] dark:hover:bg-[#1E231C]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV flujo 36 meses</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onPrintReport({
                  titulo: 'Consola de Estrés Configurable — Horizonte 36 Meses',
                  modulo: 'Resumen de Resiliencia',
                  fecha: corteInformacion,
                  esSimulado: result.isModified,
                  resumen: `Brecha original: ${formatMxn(result.brechaOriginal)} | Brecha escenario: ${formatMxn(result.brechaNueva)} | Mes crítico: ${formatMesCorto(result.mesCriticoNuevo)} | Saldo mínimo: ${formatMxn(result.saldoMinimoEscenario)} (Mes ${result.mesSaldoMinimoEscenario}).`,
                  metricas: [
                    { etiqueta: 'Brecha original', valor: formatMxn(result.brechaOriginal) },
                    { etiqueta: 'Brecha escenario', valor: formatMxn(result.brechaNueva) },
                    { etiqueta: 'Mes crítico original', valor: formatMesCorto(result.mesCriticoOriginal) },
                    { etiqueta: 'Mes crítico escenario', valor: formatMesCorto(result.mesCriticoNuevo) },
                    {
                      etiqueta: 'Saldo mínimo escenario',
                      valor: `${formatMxn(result.saldoMinimoEscenario)} (Mes ${result.mesSaldoMinimoEscenario})`,
                    },
                    { etiqueta: 'Recibido real en caja', valor: '$0' },
                  ],
                  tabla: {
                    encabezados: ['Prioridad / Rubro', 'Categoría', 'Presupuesto', 'Recorte', 'Financiado', 'Estado'],
                    filas: result.impactosOrdenados.map((item) => [
                      item.rubro,
                      item.categoria,
                      formatMxn(item.presupuestoEscenario),
                      formatMxn(item.montoRecortado),
                      formatMxn(item.montoFinanciado),
                      item.estado,
                    ]),
                  },
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg hover:bg-[#FAF8F3] dark:hover:bg-[#1E231C]"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>PDF escenario</span>
            </button>

            <button
              type="button"
              onClick={handleResetConsole}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#6B4423] text-white hover:bg-[#55361B]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restablecer a situación original</span>
            </button>
          </div>
        </div>

        {/* Aviso crítico de caja real */}
        <div className="p-3.5 rounded-lg bg-[#FEF7E0] dark:bg-[#2E250B] border border-[#F3DC8D] dark:border-[#5C4813] flex items-start gap-2.5 text-xs text-[#713F12] dark:text-[#FDE68A]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#854D0E] dark:text-[#FACC15]" />
          <p className="leading-relaxed">
            <strong>Confirmado en plan NO es dinero en caja:</strong> de los $3,145,658 confirmados en
            plan (88.9 %), el <strong>recibido real en todas las fuentes es $0</strong> a la fecha.
            Whitley Fund for Nature ($1,285,825) es asignación de planeación (convocatoria 2027 cerró
            el 30 oct 2026; próximo ciclo 2028), no confirmación del financiador.
          </p>
        </div>

        {/* Resultados Antes / Después */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C]">
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Brecha total (36 meses)</p>
            <div className="mt-1.5 flex items-baseline gap-2 flex-wrap">
              <span className="text-xl font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F5F2EB]">
                {formatMxn(result.brechaNueva)}
              </span>
              {result.diferenciaBrecha !== 0 && (
                <span
                  className={`text-xs font-mono tabular-nums font-semibold ${
                    result.diferenciaBrecha > 0
                      ? 'text-[#991B1B] dark:text-[#FCA5A5]'
                      : 'text-[#14532D] dark:text-[#86EFAC]'
                  }`}
                >
                  ({result.diferenciaBrecha > 0 ? '+' : ''}
                  {formatMxn(result.diferenciaBrecha)})
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] mt-1 font-mono tabular-nums">
              Original: {formatMxn(result.brechaOriginal)}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C]">
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Mes crítico (primer saldo &lt; $0)</p>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="text-xl font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F5F2EB]">
                {formatMesCorto(result.mesCriticoNuevo)}
              </span>
              {result.mesCriticoNuevo !== result.mesCriticoOriginal && (
                <span className="text-xs text-[#6B4423] dark:text-[#E5B88B] font-mono">
                  (antes {formatMesCorto(result.mesCriticoOriginal)})
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] mt-1 font-mono tabular-nums">
              Original: {formatMesCorto(result.mesCriticoOriginal)}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C]">
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Saldo mínimo en el horizonte</p>
            <div className="mt-1.5">
              <span
                className={`text-xl font-mono font-semibold tabular-nums ${
                  result.saldoMinimoEscenario < 0
                    ? 'text-[#991B1B] dark:text-[#FCA5A5]'
                    : 'text-[#14532D] dark:text-[#86EFAC]'
                }`}
              >
                {formatMxn(result.saldoMinimoEscenario)}
              </span>
              <span className="ml-1.5 text-xs font-mono text-[#57534E] dark:text-[#A8A29E]">
                en Mes {result.mesSaldoMinimoEscenario}
              </span>
            </div>
            <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] mt-1 font-mono tabular-nums">
              Original: {formatMxn(result.saldoMinimoOriginal)} (Mes {result.mesSaldoMinimoOriginal})
            </p>
          </div>

          <div className={`p-4 rounded-xl border ${semaforoBoxClass}`}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#44403C] dark:text-[#D6D3CD]">
                Semáforo resultante
              </p>
              <SemaphoreBadge status={result.semaforoNuevo} />
            </div>
            <p className="text-[11px] leading-relaxed text-[#44403C] dark:text-[#D6D3CD] mt-2">
              {result.reglaSemaforoTexto}
            </p>
          </div>
        </div>
      </section>

      {/* Parámetros de Choques Combinables */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#1A4D2E] dark:text-[#86EFAC]" />
          <h3 className="text-base font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
            1. Motor de choques simultáneos combinables (Choque 1 y Choque 2)
          </h3>
        </div>
        <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
          Cada choque de ingreso afecta únicamente los desembolsos que ocurren desde su mes de inicio
          y dentro de su duración. Un retraso que empuje un desembolso más allá del mes 36 queda
          fuera del horizonte y aumenta la brecha del plan.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ShockEditorCard title="Choque 1" shock={shock1} onChange={setShock1} />
          <ShockEditorCard title="Choque 2" shock={shock2} onChange={setShock2} />
        </div>
      </section>

      {/* Palancas de Respuesta Activables en Vivo */}
      <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
            2. Palancas de respuesta activables en vivo
          </h3>
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
            Cada palanca muestra explícitamente su costo o pérdida operativa y desde qué mes aplica.
            Las herramientas sin respaldo en los datos aparecen deshabilitadas.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          {/* Palanca 1: Recortar rubro de gasto */}
          <div className="p-4 rounded-xl bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                A) Recortar rubro / línea de gasto (%)
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#14532D] dark:text-[#86EFAC]">
                Libera {formatMxn(result.palancasResumen.rubroLiberadoMxn)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label className="space-y-1 sm:col-span-3">
                <span className="font-medium text-[#44403C] dark:text-[#D6D3CD]">Rubro a recortar</span>
                <select
                  value={levers.recorteRubroLinea}
                  onChange={(e) =>
                    setLevers({ ...levers, recorteRubroLinea: e.target.value as ExpenseTargetId })
                  }
                  className="w-full rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-white dark:bg-[#181C16] px-2.5 py-2 text-xs"
                >
                  {nonCoreTargets.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#44403C] dark:text-[#D6D3CD]">
                  Recorte ({levers.recorteRubroPct}%)
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={levers.recorteRubroPct}
                  onChange={(e) =>
                    setLevers({ ...levers, recorteRubroPct: Number(e.target.value) })
                  }
                  className="w-full accent-[#1A4D2E]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#44403C] dark:text-[#D6D3CD]">Desde mes</span>
                <input
                  type="number"
                  min={1}
                  max={36}
                  value={levers.recorteRubroMesInicio}
                  onChange={(e) =>
                    setLevers({
                      ...levers,
                      recorteRubroMesInicio: Math.min(36, Math.max(1, Number(e.target.value) || 1)),
                    })
                  }
                  className="w-full rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-white dark:bg-[#181C16] px-2.5 py-1.5 font-mono tabular-nums"
                />
              </label>
            </div>

            <p className="text-[11px] text-[#6B4423] dark:text-[#E5B88B]">
              <strong>Qué se pierde / reduce:</strong> {result.palancasResumen.rubroImpactoTexto}
            </p>
          </div>

          {/* Palanca 2: Pausar o reducir actividad del núcleo */}
          <div className="p-4 rounded-xl bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                B) Pausar / reducir actividad del núcleo (%)
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#14532D] dark:text-[#86EFAC]">
                Libera {formatMxn(result.palancasResumen.nucleoLiberadoMxn)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label className="space-y-1 sm:col-span-3">
                <span className="font-medium text-[#44403C] dark:text-[#D6D3CD]">
                  Actividad del núcleo de campo
                </span>
                <select
                  value={levers.pausaNucleoActividad}
                  onChange={(e) =>
                    setLevers({
                      ...levers,
                      pausaNucleoActividad: e.target.value as ExpenseTargetId,
                    })
                  }
                  className="w-full rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-white dark:bg-[#181C16] px-2.5 py-2 text-xs"
                >
                  {nucleoTargets.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-[#44403C] dark:text-[#D6D3CD]">
                  Reducción / pausa ({levers.pausaNucleoPct}%)
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={levers.pausaNucleoPct}
                  onChange={(e) =>
                    setLevers({ ...levers, pausaNucleoPct: Number(e.target.value) })
                  }
                  className="w-full accent-[#6B4423]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#44403C] dark:text-[#D6D3CD]">Desde mes</span>
                <input
                  type="number"
                  min={1}
                  max={36}
                  value={levers.pausaNucleoMesInicio}
                  onChange={(e) =>
                    setLevers({
                      ...levers,
                      pausaNucleoMesInicio: Math.min(36, Math.max(1, Number(e.target.value) || 1)),
                    })
                  }
                  className="w-full rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-white dark:bg-[#181C16] px-2.5 py-1.5 font-mono tabular-nums"
                />
              </label>
            </div>

            <p className="text-[11px] text-[#991B1B] dark:text-[#FCA5A5]">
              <strong>Impacto visible en campo:</strong> {result.palancasResumen.nucleoImpactoTexto}
            </p>
          </div>

          {/* Palanca 3: Acelerar procuración buyer personas */}
          <div className="p-4 rounded-xl bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
                C) Acelerar procuración (buyer personas / donantes)
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#FEF7E0] text-[#854D0E] border border-[#F3DC8D] dark:bg-[#2E250B] dark:text-[#FDE047] dark:border-[#5C4813]">
                Hipótesis no confirmada
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="font-medium text-[#44403C] dark:text-[#D6D3CD]">
                  Monto por obtener (máx. $394,286)
                </span>
                <input
                  type="number"
                  min={0}
                  max={394286}
                  step={5000}
                  value={levers.procuracionMonto}
                  onChange={(e) =>
                    setLevers({
                      ...levers,
                      procuracionMonto: Math.min(394286, Math.max(0, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-full rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-white dark:bg-[#181C16] px-2.5 py-1.5 font-mono tabular-nums"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#44403C] dark:text-[#D6D3CD]">
                  Meses de gestión antes del ingreso
                </span>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={levers.procuracionMesesGestion}
                  onChange={(e) =>
                    setLevers({
                      ...levers,
                      procuracionMesesGestion: Math.min(24, Math.max(1, Number(e.target.value) || 3)),
                    })
                  }
                  className="w-full rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-white dark:bg-[#181C16] px-2.5 py-1.5 font-mono tabular-nums"
                />
              </label>
            </div>

            <div className="text-[11px] leading-relaxed text-[#57534E] dark:text-[#A8A29E] space-y-1">
              <p>
                Embudo base hipótesis: $100,000 (hoja real en $0).{' '}
                {levers.procuracionMonto > 0 ? (
                  <>
                    El ingreso de{' '}
                    <strong className="font-mono text-[#14532D] dark:text-[#86EFAC]">
                      {formatMxn(result.palancasResumen.procuracionIngresoMxn)}
                    </strong>{' '}
                    entra en el <strong>Mes {result.palancasResumen.procuracionMesIngreso}</strong>{' '}
                    (tras {levers.procuracionMesesGestion} mes(es) de gestión), con un costo operativo
                    de campaña y seguimiento del 10 % (
                    <strong className="font-mono text-[#991B1B] dark:text-[#FCA5A5]">
                      -{formatMxn(result.palancasResumen.procuracionCostoMxn)}
                    </strong>
                    ).
                  </>
                ) : (
                  'Inactiva ($0 gestionados).'
                )}
              </p>
            </div>
          </div>

          {/* Palanca 4 + Tipo de cambio: Controles deshabilitados por falta de datos */}
          <div className="p-4 rounded-xl bg-[#F2EFE7] dark:bg-[#151814] border border-[#E5DFD3] dark:border-[#2E352C] space-y-3 opacity-85">
            <div className="flex items-center gap-2 text-[#57534E] dark:text-[#A8A29E]">
              <Lock className="w-4 h-4 shrink-0" />
              <span className="font-semibold">Controles no aplicables (deshabilitados)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-medium text-[#57534E] dark:text-[#A8A29E]">
                  Uso de reservas institucionales
                </span>
                <input
                  type="text"
                  disabled
                  value="$0 · No existe reserva en los datos"
                  className="w-full rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-[#EAE6DC] dark:bg-[#1B1F1A] px-2.5 py-2 text-xs text-[#57534E] dark:text-[#A8A29E] cursor-not-allowed"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-[#57534E] dark:text-[#A8A29E]">
                  Tipo de cambio (MXN / USD)
                </span>
                <input
                  type="text"
                  disabled
                  value="No aplica (sin moneda extranjera)"
                  className="w-full rounded-lg border border-[#D6CEBE] dark:border-[#384036] bg-[#EAE6DC] dark:bg-[#1B1F1A] px-2.5 py-2 text-xs text-[#57534E] dark:text-[#A8A29E] cursor-not-allowed"
                />
              </label>
            </div>

            <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
              Las cifras del plan 2026–2028 están expresadas en pesos mexicanos (MXN) y no existe
              fondo de reserva ni efectivo en caja ($0 recibidos).
            </p>
          </div>
        </div>
      </section>

      {/* Prioridad de Impacto: Qué queda sin financiamiento o se reduce */}
      <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
              3. Qué queda sin financiamiento o se reduce (orden de protección del núcleo)
            </h3>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
              Ante una brecha nueva de <strong className="font-mono">{formatMxn(result.brechaNueva)}</strong>, el
              modelo recorta primero los rubros no núcleo (operación, MIP/certificación, procuración) y
              protege al final el núcleo de campo (MEAL, monitoreo OE2 y mediación OE1 al último).
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                <th className="py-2 pr-3 font-semibold">Orden y rubro</th>
                <th className="py-2 px-2 font-semibold">Clasificación</th>
                <th className="py-2 px-2 font-semibold">Actividades</th>
                <th className="py-2 px-2 font-semibold text-right">Presupuesto</th>
                <th className="py-2 px-2 font-semibold text-right">Sin financiamiento / recorte</th>
                <th className="py-2 px-2 font-semibold text-right">Financiado</th>
                <th className="py-2 pl-2 font-semibold">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
              {result.impactosOrdenados.map((row) => (
                <tr key={row.id} className="hover:bg-[#FAF8F3] dark:hover:bg-[#1E231C]">
                  <td className="py-2.5 pr-3 font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                    {row.rubro}
                  </td>
                  <td className="py-2.5 px-2 text-[#57534E] dark:text-[#A8A29E] whitespace-nowrap">
                    {row.categoria}
                  </td>
                  <td className="py-2.5 px-2 text-[#57534E] dark:text-[#A8A29E]">
                    {row.actividades}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatMxn(row.presupuestoEscenario)}
                  </td>
                  <td
                    className={`py-2.5 px-2 text-right font-mono tabular-nums font-semibold ${
                      row.montoRecortado > 0
                        ? 'text-[#991B1B] dark:text-[#FCA5A5]'
                        : 'text-[#57534E] dark:text-[#A8A29E]'
                    }`}
                  >
                    {formatMxn(row.montoRecortado)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#14532D] dark:text-[#86EFAC]">
                    {formatMxn(row.montoFinanciado)}
                  </td>
                  <td className="py-2.5 pl-2 whitespace-nowrap font-medium">
                    <span
                      className={
                        row.estado === 'Protegido'
                          ? 'text-[#14532D] dark:text-[#86EFAC]'
                          : row.estado === 'Reducción parcial'
                            ? 'text-[#854D0E] dark:text-[#FDE047]'
                            : 'text-[#991B1B] dark:text-[#FCA5A5]'
                      }
                    >
                      {row.estado}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
          Nota de asignaciones del POA: en el plan base de Año 3, ACT-16 ($121,659 · OE2) y ACT-18
          ($51,052 · continuidad) figuran actualmente sin financiador asignado ($172,711 de brecha de
          Año 3), además de $221,575 de brecha en Año 1.
        </p>
      </section>

      {/* Tabla de flujo mensual a 36 meses (scrollable) */}
      <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
              4. Flujo de caja mensual a 36 meses (Original vs. Escenario)
            </h3>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
              Ingresos planificados en mes 1 ($1,402,113), mes 13 ($1,344,391) y mes 25 ($399,154).
              Gasto uniforme mensual = requerido anual / 12.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-[#44403C] dark:text-[#D6D3CD]">
            Totales escenario: Ingreso {formatMxn(result.ingresosTotalesEscenario)} · Gasto{' '}
            {formatMxn(result.gastosTotalesEscenario)}
          </div>
        </div>

        <div className="max-h-96 overflow-auto border border-[#EFECE4] dark:border-[#262C24] rounded-lg">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-[#FAF8F3] dark:bg-[#1E231C] border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Mes</th>
                <th className="py-2.5 px-3 font-semibold text-right">Ingreso original</th>
                <th className="py-2.5 px-3 font-semibold text-right">Ingreso escenario</th>
                <th className="py-2.5 px-3 font-semibold text-right">Gasto original</th>
                <th className="py-2.5 px-3 font-semibold text-right">Gasto escenario</th>
                <th className="py-2.5 px-3 font-semibold text-right">Saldo acum. original</th>
                <th className="py-2.5 px-3 font-semibold text-right">Saldo acum. escenario</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
              {result.flujoMensual.map((row) => {
                const isCritEsc = result.mesCriticoNuevo === row.mes;
                const isMinEsc = result.mesSaldoMinimoEscenario === row.mes;
                return (
                  <tr
                    key={row.mes}
                    className={
                      isCritEsc
                        ? 'bg-[#FDECEC]/60 dark:bg-[#311313]/50'
                        : 'hover:bg-[#FAF8F3] dark:hover:bg-[#1E231C]'
                    }
                  >
                    <td className="py-2 px-3 font-mono tabular-nums whitespace-nowrap">
                      <span className="font-semibold">Mes {row.mes}</span>
                      <span className="ml-1.5 text-[10px] text-[#57534E] dark:text-[#A8A29E]">
                        (Año {row.anio})
                      </span>
                      {isCritEsc && (
                        <span className="ml-1.5 text-[10px] font-sans font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                          · Crítico
                        </span>
                      )}
                      {isMinEsc && (
                        <span className="ml-1.5 text-[10px] font-sans font-semibold text-[#854D0E] dark:text-[#FDE047]">
                          · Mínimo
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-[#57534E] dark:text-[#A8A29E]">
                      {formatMxn(row.ingresoOriginal)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-medium">
                      {formatMxn(row.ingresoEscenario)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-[#57534E] dark:text-[#A8A29E]">
                      {formatMxn(row.gastoOriginal)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-medium">
                      {formatMxn(row.gastoEscenario)}
                    </td>
                    <td
                      className={`py-2 px-3 text-right font-mono tabular-nums ${
                        row.saldoAcumOriginal < 0
                          ? 'text-[#991B1B] dark:text-[#FCA5A5]'
                          : 'text-[#57534E] dark:text-[#A8A29E]'
                      }`}
                    >
                      {formatMxn(row.saldoAcumOriginal)}
                    </td>
                    <td
                      className={`py-2 px-3 text-right font-mono tabular-nums font-semibold ${
                        row.saldoAcumEscenario < 0
                          ? 'text-[#991B1B] dark:text-[#FCA5A5]'
                          : 'text-[#14532D] dark:text-[#86EFAC]'
                      }`}
                    >
                      {formatMxn(row.saldoAcumEscenario)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Tabla de Estado por Fuente + Supuestos Declarados */}
      <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
            5. Estado por fuente de financiamiento y supuestos declarados del modelo
          </h3>
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
            Distinción entre asignado/confirmado en plan ($3,145,658) y dinero recibido real ($0 en
            todas las fuentes).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                <th className="py-2.5 pr-3 font-semibold">Fuente</th>
                <th className="py-2.5 px-2 font-semibold">Periodo / reparto</th>
                <th className="py-2.5 px-2 font-semibold text-right">Solicitado / planeación</th>
                <th className="py-2.5 px-2 font-semibold text-right">Confirmado en plan</th>
                <th className="py-2.5 px-2 font-semibold text-right">Recibido real</th>
                <th className="py-2.5 px-2 font-semibold">Restricción</th>
                <th className="py-2.5 pl-2 font-semibold">Nota documental</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
              {CONSOLE_SOURCE_STATUS_TABLE.map((row) => (
                <tr key={row.id} className="hover:bg-[#FAF8F3] dark:hover:bg-[#1E231C]">
                  <td className="py-2.5 pr-3 font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                    {row.fuente}
                    {row.esHipotesis && (
                      <span className="ml-1.5 text-[10px] font-medium text-[#854D0E] dark:text-[#FDE047]">
                        (Hipótesis)
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-2 text-[#57534E] dark:text-[#A8A29E]">{row.periodo}</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatMxn(row.solicitadoOAsignacionMxn)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums font-semibold">
                    {formatMxn(row.confirmadoEnPlanMxn)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                    {formatMxn(row.recibidoMxn)}
                  </td>
                  <td className="py-2.5 px-2 text-[#44403C] dark:text-[#D6D3CD] max-w-xs">
                    {row.restriccion}
                  </td>
                  <td className="py-2.5 pl-2 text-[#57534E] dark:text-[#A8A29E] max-w-sm leading-relaxed">
                    {row.naturaleza}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#EFECE4] dark:border-[#262C24] text-xs text-[#57534E] dark:text-[#A8A29E]">
          <div className="space-y-1.5 leading-relaxed">
            <p className="font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
              Supuestos declarados del flujo a 36 meses
            </p>
            <ul className="list-disc pl-4 space-y-1">
              <li>Horizonte de 36 meses (Mes 1 = inicio del Año 1; saldo inicial = $0 por $0 recibidos).</li>
              <li>
                Gasto uniforme mensual = requerido anual / 12 (Año 1 $1,623,688; Año 2 $1,344,391; Año
                3 $571,865). Total: $3,539,944.
              </li>
              <li>
                Desembolsos planificados al inicio de cada año: Mes 1 $1,402,113 · Mes 13 $1,344,391 ·
                Mes 25 $399,154. El paquete Años 2–3 ($1,743,545) se reparte proporcionalmente entre
                Año 2 y Año 3.
              </li>
              <li>
                Situación original resultante: Mes crítico 11 y brecha total de $394,286.
              </li>
            </ul>
          </div>

          <div className="space-y-1.5 leading-relaxed">
            <p className="font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
              Núcleo de campo y notas de prudencia
            </p>
            <ul className="list-disc pl-4 space-y-1">
              <li>
                Núcleo de campo ($591,147): Año 1 $112,460 (ACT-02 $18k, ACT-04 $47,240, ACT-05
                $23,620, ACT-06 $23,600), Año 2 $336,934 (ACT-12 $208,822, ACT-13 $128,112), Año 3
                $141,753 (ACT-16 $121,659, ACT-17 $20,094).
              </li>
              <li>
                Objetivos y áreas: OE1 mediación, OE2 monitoreo, OE3 certificación/MIP,
                procuración/comunicación y MEAL.
              </li>
              <li>
                Riesgo de doble conteo de $395,125 (Rufford + Global EbA entre Año 1 y paquete MIP).
              </li>
              <li>
                Cada simulación opera únicamente en memoria local y es 100 % reversible.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Referencia compacta al estado de los otros módulos (M0–M3) */}
      <details className="bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-4">
        <summary className="cursor-pointer list-none flex items-center justify-between gap-2 text-xs font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Estado de simulaciones en los demás módulos del tablero (M0–M3)</span>
          </span>
          <ChevronDown className="w-4 h-4" />
        </summary>

        <div className="mt-4 space-y-3">
          {anyOtherSimulated && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onResetAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#6B4423] text-[#6B4423] dark:text-[#E5B88B] dark:border-[#E5B88B]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restablecer módulos M0–M3</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {summaries.map((s, i) => (
              <div
                key={`${s.moduleId}-${i}`}
                className="p-3 rounded-lg bg-white dark:bg-[#181C16] border border-[#E5DFD3] dark:border-[#2E352C] flex items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <p className="font-semibold text-[#1C1917] dark:text-[#F5F2EB]">{s.modulo}</p>
                  <p className="text-[#57534E] dark:text-[#A8A29E]">{s.escenario}</p>
                  <button
                    type="button"
                    onClick={() => onNavigate(s.moduleId)}
                    className="inline-flex items-center gap-1 text-[#1A4D2E] dark:text-[#86EFAC] font-medium hover:underline pt-1"
                  >
                    <span>Ir al módulo</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
                <SemaphoreBadge status={s.semaforo} />
              </div>
            ))}
          </div>
        </div>
      </details>
    </div>
  );
}
