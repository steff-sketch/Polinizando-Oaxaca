import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  Download,
  Printer,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import type { EvidenceGrade, SemaphoreStatus, SourceCitation } from '../../types/dashboard';

export function SemaphoreBadge({
  status,
  customLabel,
}: {
  status: SemaphoreStatus | 'verde' | 'ambar' | 'rojo';
  customLabel?: string;
}) {
  const map: Record<string, { label: string; cls: string }> = {
    resiste: {
      label: customLabel || 'Resiste',
      cls: 'bg-[#E8F3EB] text-[#14532D] border-[#B7DBC2] dark:bg-[#162C1E] dark:text-[#86EFAC] dark:border-[#265134]',
    },
    verde: {
      label: customLabel || 'Verde · En regla',
      cls: 'bg-[#E8F3EB] text-[#14532D] border-[#B7DBC2] dark:bg-[#162C1E] dark:text-[#86EFAC] dark:border-[#265134]',
    },
    se_adapta: {
      label: customLabel || 'Se adapta',
      cls: 'bg-[#FEF7E0] text-[#854D0E] border-[#F3DC8D] dark:bg-[#2E250B] dark:text-[#FDE047] dark:border-[#5C4813]',
    },
    ambar: {
      label: customLabel || 'Ámbar · Parcial',
      cls: 'bg-[#FEF7E0] text-[#854D0E] border-[#F3DC8D] dark:bg-[#2E250B] dark:text-[#FDE047] dark:border-[#5C4813]',
    },
    se_rompe: {
      label: customLabel || 'Se rompe',
      cls: 'bg-[#FDECEC] text-[#991B1B] border-[#F5BDBD] dark:bg-[#311313] dark:text-[#FCA5A5] dark:border-[#662626]',
    },
    rojo: {
      label: customLabel || 'Rojo · Sin financiador / Alerta',
      cls: 'bg-[#FDECEC] text-[#991B1B] border-[#F5BDBD] dark:bg-[#311313] dark:text-[#FCA5A5] dark:border-[#662626]',
    },
  };

  const current = map[status] || map.ambar;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium border rounded-md whitespace-nowrap shrink-0 ${current.cls}`}
    >
      {current.label}
    </span>
  );
}

export function EvidenceCitationButton({
  fuenteIds,
  grado,
  fuentes,
  onJumpToSources,
}: {
  fuenteIds?: number[];
  grado?: EvidenceGrade;
  fuentes: SourceCitation[];
  onJumpToSources?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const matched = fuentes.filter((f) => fuenteIds?.includes(f.id));

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 text-xs text-[#5C3D24] dark:text-[#D6B89C] hover:text-[#1A4D2E] dark:hover:text-[#A7E3B9] underline decoration-dotted underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A4D2E] rounded px-1 py-0.5 whitespace-nowrap"
        title="Ver fuente Oxford y grado de evidencia"
      >
        <BookOpen className="w-3.5 h-3.5 shrink-0" />
        <span>
          {grado ? `Evidencia ${grado}` : 'Fuente'}
          {fuenteIds && fuenteIds.length > 0 ? ` · Ref. ${fuenteIds.join(', ')}` : ''}
        </span>
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Cita bibliográfica Oxford"
          className="absolute z-40 left-0 mt-1.5 w-80 sm:w-96 p-3.5 bg-white dark:bg-[#1B1F1A] border border-[#D8D1C5] dark:border-[#343B32] rounded-lg shadow-lg text-xs text-[#292524] dark:text-[#E7E3DA] space-y-2"
        >
          <div className="flex items-center justify-between border-b border-[#ECE7DD] dark:border-[#2C332B] pb-1.5">
            <span className="font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">
              {grado ? `Grado de evidencia: ${grado}` : 'Respaldo documental'}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-stone-500 hover:text-stone-900 dark:hover:text-white px-1"
            >
              Cerrar
            </button>
          </div>
          {matched.length > 0 ? (
            <ul className="space-y-1.5 leading-relaxed">
              {matched.map((m) => (
                <li key={m.id}>
                  <span className="font-mono font-semibold text-[#6B4423] dark:text-[#E5B88B]">
                    [{m.id}]
                  </span>{' '}
                  {m.citaOxford}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-stone-600 dark:text-stone-400">
              Fuente interna: Sistema de Procuración / Documentos de Planeación 2026.
            </p>
          )}
          {onJumpToSources && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onJumpToSources();
              }}
              className="text-[#1A4D2E] dark:text-[#86EFAC] font-medium hover:underline"
            >
              Ir al índice completo de fuentes Oxford →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function StressPanelShell({
  titulo,
  subtitulo,
  semaforo,
  esSimulado,
  explicacion,
  formula,
  onReset,
  onExportCsv,
  onExportPdf,
  children,
}: {
  titulo: string;
  subtitulo: string;
  semaforo: SemaphoreStatus;
  esSimulado: boolean;
  explicacion: string;
  formula: string;
  onReset: () => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
  children: React.ReactNode;
}) {
  const [showFormula, setShowFormula] = useState(false);

  return (
    <section
      aria-label={`Prueba de estrés: ${titulo}`}
      className="bg-[#FAF8F3] dark:bg-[#191D17] border border-[#D8D1C5] dark:border-[#30372E] rounded-xl p-5 space-y-4 shadow-sm"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#E7E2D8] dark:border-[#2B3129] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-[#6B4423] dark:text-[#EAB308]" />
            <h3 className="text-lg font-semibold text-[#1A4D2E] dark:text-[#D9F2DF]">
              Prueba de estrés · {titulo}
            </h3>
            <SemaphoreBadge status={semaforo} />
          </div>
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{subtitulo}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFormula((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg bg-white dark:bg-[#222720] hover:bg-[#F1EDE3] dark:hover:bg-[#2C332A] transition-colors whitespace-nowrap"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>{showFormula ? 'Ocultar cálculo' : 'Ver cálculo'}</span>
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg bg-white dark:bg-[#222720] hover:bg-[#F1EDE3] dark:hover:bg-[#2C332A] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV escenario</span>
          </button>
          <button
            type="button"
            onClick={onExportPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] dark:border-[#384036] rounded-lg bg-white dark:bg-[#222720] hover:bg-[#F1EDE3] dark:hover:bg-[#2C332A] transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>PDF escenario</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            disabled={!esSimulado}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#6B4423] text-white hover:bg-[#55361B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restablecer escenario</span>
          </button>
        </div>
      </div>

      {esSimulado && (
        <div
          role="status"
          className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#FEF7E0] text-[#854D0E] border border-[#F3DC8D] dark:bg-[#2E250B] dark:text-[#FDE047] dark:border-[#5C4813] rounded-lg"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Estás viendo un escenario simulado. Los datos base del PDF permanecen intactos en memoria.
          </span>
        </div>
      )}

      <div>{children}</div>

      <div className="pt-2 border-t border-[#E7E2D8] dark:border-[#2B3129] space-y-2">
        <p className="text-sm text-[#292524] dark:text-[#E7E3DA] leading-relaxed">
          <span className="font-semibold text-[#1A4D2E] dark:text-[#86EFAC]">Lectura llana: </span>
          {explicacion}
        </p>
        {showFormula && (
          <div className="p-3 bg-white dark:bg-[#121511] border border-[#DFD8CA] dark:border-[#2E342C] rounded-lg font-mono text-xs text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
            {formula}
          </div>
        )}
      </div>
    </section>
  );
}
