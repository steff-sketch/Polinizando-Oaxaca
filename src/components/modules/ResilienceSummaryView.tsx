import React from 'react';
import { Download, Printer, RotateCcw, ShieldCheck } from 'lucide-react';
import type { ModuleId, ModuleResilienceSummary } from '../../types/dashboard';
import { exportToCsv, type PrintableReportData } from '../../utils/exportUtils';
import { SemaphoreBadge } from '../ui/SharedUI';

interface ResilienceSummaryProps {
  summaries: ModuleResilienceSummary[];
  onResetAll: () => void;
  onNavigate: (id: ModuleId) => void;
  onPrintReport: (report: PrintableReportData) => void;
  corteInformacion: string;
}

export default function ResilienceSummaryView({
  summaries,
  onResetAll,
  onNavigate,
  onPrintReport,
  corteInformacion,
}: ResilienceSummaryProps) {
  const anySimulated = summaries.some((s) => s.esSimulado);
  const countResiste = summaries.filter((s) => s.semaforo === 'resiste').length;
  const countAdapta = summaries.filter((s) => s.semaforo === 'se_adapta').length;
  const countRompe = summaries.filter((s) => s.semaforo === 'se_rompe').length;

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-[#181C16] border border-[#DFD8CA] dark:border-[#2E352C] rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#6B4423] dark:text-[#E5B88B] font-medium">
              Tablero agregado del motor de pruebas de estrés
            </p>
            <h2 className="text-2xl font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
              Resumen de resiliencia por módulo
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportToCsv(
                  'resumen_resiliencia_polinizando_oaxaca.csv',
                  ['Módulo', 'Escenario activo', 'Estado', 'Resultado', 'Semáforo'],
                  summaries.map((s) => [
                    s.modulo,
                    s.escenario,
                    s.esSimulado ? 'Simulado' : 'Base PDF',
                    s.resultado,
                    s.semaforo,
                  ])
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV resumen</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onPrintReport({
                  titulo: 'Resumen Consolidado de Resiliencia por Módulo',
                  modulo: 'Todos los módulos (M0–M3)',
                  fecha: corteInformacion,
                  esSimulado: anySimulated,
                  resumen: `${countResiste} módulos en Resiste, ${countAdapta} en Se adapta, ${countRompe} en Se rompe.`,
                  metricas: [
                    { etiqueta: 'Resiste', valor: `${countResiste}` },
                    { etiqueta: 'Se adapta', valor: `${countAdapta}` },
                    { etiqueta: 'Se rompe', valor: `${countRompe}` },
                  ],
                  tabla: {
                    encabezados: ['Módulo', 'Escenario', 'Resultado', 'Semáforo'],
                    filas: summaries.map((s) => [s.modulo, s.escenario, s.resultado, s.semaforo]),
                  },
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>PDF resumen</span>
            </button>
            <button
              type="button"
              onClick={onResetAll}
              disabled={!anySimulated}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#6B4423] text-white hover:bg-[#55361B] disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restablecer todo</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-[#E8F3EB] border border-[#B7DBC2] dark:bg-[#162C1E] dark:border-[#265134]">
            <p className="text-xs text-[#14532D] dark:text-[#86EFAC]">Resiste</p>
            <p className="text-2xl font-mono font-semibold tabular-nums mt-1">{countResiste}</p>
          </div>
          <div className="p-4 rounded-lg bg-[#FEF7E0] border border-[#F3DC8D] dark:bg-[#2E250B] dark:border-[#5C4813]">
            <p className="text-xs text-[#854D0E] dark:text-[#FDE047]">Se adapta</p>
            <p className="text-2xl font-mono font-semibold tabular-nums mt-1">{countAdapta}</p>
          </div>
          <div className="p-4 rounded-lg bg-[#FDECEC] border border-[#F5BDBD] dark:bg-[#311313] dark:border-[#662626]">
            <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">Se rompe</p>
            <p className="text-2xl font-mono font-semibold tabular-nums mt-1">{countRompe}</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E5DFD3] dark:border-[#2E352C] text-[#57534E] dark:text-[#A8A29E]">
                <th className="py-2.5 pr-3 font-semibold">Módulo</th>
                <th className="py-2.5 px-2 font-semibold">Escenario activo</th>
                <th className="py-2.5 px-2 font-semibold">Resultado</th>
                <th className="py-2.5 px-2 font-semibold">Semáforo</th>
                <th className="py-2.5 pl-2 font-semibold">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262C24]">
              {summaries.map((s, i) => (
                <tr key={`${s.moduleId}-${i}`} className="hover:bg-[#FAF8F3] dark:hover:bg-[#1E231C]">
                  <td className="py-3 pr-3 font-semibold whitespace-nowrap">{s.modulo}</td>
                  <td className="py-3 px-2">
                    <span className="font-medium">{s.escenario}</span>
                    {s.esSimulado && (
                      <span className="ml-2 text-[11px] font-mono text-[#854D0E] dark:text-[#FDE047]">
                        (Simulado)
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-2 max-w-md leading-relaxed">{s.resultado}</td>
                  <td className="py-3 px-2">
                    <SemaphoreBadge status={s.semaforo} />
                  </td>
                  <td className="py-3 pl-2">
                    <button
                      type="button"
                      onClick={() => onNavigate(s.moduleId)}
                      className="text-[#1A4D2E] dark:text-[#86EFAC] font-medium hover:underline whitespace-nowrap"
                    >
                      Ajustar escenario →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-3.5 rounded-lg bg-[#FAF8F3] dark:bg-[#1E231C] border border-[#E5DFD3] dark:border-[#2E352C] flex items-center gap-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
          <ShieldCheck className="w-4 h-4 text-[#1A4D2E] dark:text-[#86EFAC] shrink-0" />
          <span>
            Cada prueba de estrés opera exclusivamente sobre copias en memoria y es 100 % reversible.
          </span>
        </div>
      </section>
    </div>
  );
}
