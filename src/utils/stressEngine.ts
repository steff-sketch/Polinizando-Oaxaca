import type { SemaphoreStatus, StressScenarioDef } from '../types/dashboard';

export interface FinancingStressInput {
  ruffordPct: number;
  globalEbaPct: number;
  whitleyPct: number;
  mipPct: number;
  quitarDobleConteo: boolean;
  soloMip: boolean;
}

export const DEFAULT_FINANCING_INPUT: FinancingStressInput = {
  ruffordPct: 100,
  globalEbaPct: 100,
  whitleyPct: 100,
  mipPct: 100,
  quitarDobleConteo: false,
  soloMip: false,
};

export interface FinancingStressResult {
  isModified: boolean;
  requeridoTotal: number;
  confirmadoTotal: number;
  porcentajeTotal: number;
  brechaTotal: number;
  recibidoReal: number;
  porAnio: {
    anio: string;
    requerido: number;
    confirmado: number;
    porcentaje: number;
    brecha: number;
    semaforo: SemaphoreStatus;
  }[];
  semaforoGlobal: SemaphoreStatus;
  explicacion: string;
  formula: string;
}

export function calculateFinancingStress(input: FinancingStressInput): FinancingStressResult {
  const isModified =
    input.ruffordPct !== 100 ||
    input.globalEbaPct !== 100 ||
    input.whitleyPct !== 100 ||
    input.mipPct !== 100 ||
    input.quitarDobleConteo ||
    input.soloMip;

  const reqA1 = 1623688;
  const reqA2 = 1344391;
  const reqA3 = 571865;
  const reqTotal = reqA1 + reqA2 + reqA3; // 3,539,944

  let confA1 = 0;
  let confA2A3Pool = 0;
  let formula = '';

  if (input.soloMip) {
    confA1 = 0;
    confA2A3Pool = 1348420;
    formula =
      'Escenario "Solo subvención MIP": Año 1 = $0 (sin Whitley, Rufford ni Global EbA); Años 2–3 = $1,348,420 (50 % subvención MIP). Brecha = $3,539,944 − $1,348,420 = $2,191,524.';
  } else {
    const whitleyA1 = Math.round(1285825 * (input.whitleyPct / 100));
    const ruffordA1 = Math.round(35828 * (input.ruffordPct / 100));
    const globalEbaA1 = Math.round(80460 * (input.globalEbaPct / 100));
    confA1 = whitleyA1 + ruffordA1 + globalEbaA1;

    const mipSubvencion = Math.round(1348420 * (input.mipPct / 100));
    const ruffordMip = input.quitarDobleConteo ? 0 : Math.round(145125 * (input.ruffordPct / 100));
    const globalEbaMip = input.quitarDobleConteo ? 0 : Math.round(250000 * (input.globalEbaPct / 100));
    confA2A3Pool = mipSubvencion + ruffordMip + globalEbaMip;

    formula = `Año 1 = Whitley ($1,285,825 × ${input.whitleyPct}%) + Global EbA ($80,460 × ${input.globalEbaPct}%) + Rufford ($35,828 × ${input.ruffordPct}%) = $${confA1.toLocaleString('es-MX')}. Años 2–3 = Subvención MIP ($1,348,420 × ${input.mipPct}%) ${
      input.quitarDobleConteo
        ? '− $395,125 (doble conteo Rufford+Global EbA retirado)'
        : `+ Rufford ($145,125 × ${input.ruffordPct}%) + Global EbA ($250,000 × ${input.globalEbaPct}%)`
    } = $${confA2A3Pool.toLocaleString('es-MX')}.`;
  }

  const confA2 = Math.min(reqA2, confA2A3Pool);
  const confA3 = Math.max(0, Math.min(reqA3, confA2A3Pool - confA2));

  const brechaA1 = Math.max(0, reqA1 - confA1);
  const brechaA2 = Math.max(0, reqA2 - confA2);
  const brechaA3 = Math.max(0, reqA3 - confA3);

  const confirmadoTotal = confA1 + confA2 + confA3;
  const brechaTotal = reqTotal - confirmadoTotal;
  const porcentajeTotal = Number(((confirmadoTotal / reqTotal) * 100).toFixed(1));

  const sem = (pct: number): SemaphoreStatus =>
    pct >= 95 ? 'resiste' : pct >= 70 ? 'se_adapta' : 'se_rompe';

  const pctA1 = Number(((confA1 / reqA1) * 100).toFixed(1));
  const pctA2 = Number(((confA2 / reqA2) * 100).toFixed(1));
  const pctA3 = Number(((confA3 / reqA3) * 100).toFixed(1));

  const semaforoGlobal: SemaphoreStatus =
    !isModified
      ? 'se_adapta'
      : porcentajeTotal >= 85
        ? 'resiste'
        : porcentajeTotal >= 60
          ? 'se_adapta'
          : 'se_rompe';

  let explicacion = '';
  if (!isModified) {
    explicacion =
      'Escenario base del Sistema de Procuración: 88.9 % asignado en plan ($3,145,658), brecha de $394,286 y $0 recibidos a la fecha.';
  } else if (input.soloMip) {
    explicacion =
      'Sin Whitley (ciclo 2028) ni fuentes previstas en riesgo (Rufford y Global EbA), el Año 1 queda descubierto y la operación debe reducirse al núcleo mínimo viable C1–C2.';
  } else if (input.quitarDobleConteo) {
    explicacion =
      'Al retirar el posible doble conteo de $395,125 (Rufford + Global EbA entre Año 1 y paquete MIP), la cobertura del plan baja a ' +
      `${porcentajeTotal}% y la brecha sube a $${brechaTotal.toLocaleString('es-MX')}.`;
  } else {
    explicacion = `Con la confirmación simulada, el plan cubre ${porcentajeTotal}% ($${confirmadoTotal.toLocaleString('es-MX')}) y deja una brecha de $${brechaTotal.toLocaleString('es-MX')}. Recibido real sigue en $0.`;
  }

  return {
    isModified,
    requeridoTotal: reqTotal,
    confirmadoTotal,
    porcentajeTotal,
    brechaTotal,
    recibidoReal: 0,
    porAnio: [
      { anio: 'Año 1', requerido: reqA1, confirmado: confA1, porcentaje: pctA1, brecha: brechaA1, semaforo: sem(pctA1) },
      { anio: 'Año 2', requerido: reqA2, confirmado: confA2, porcentaje: pctA2, brecha: brechaA2, semaforo: sem(pctA2) },
      { anio: 'Año 3', requerido: reqA3, confirmado: confA3, porcentaje: pctA3, brecha: brechaA3, semaforo: sem(pctA3) },
    ],
    semaforoGlobal,
    explicacion,
    formula,
  };
}

export interface PopulationStressInput {
  apicultores: number;
  colmenasPorApicultor: number;
  fuenteSuperficie: 'siap' | 'periodistica_min' | 'periodistica_max';
}

export const DEFAULT_POPULATION_INPUT: PopulationStressInput = {
  apicultores: 188,
  colmenasPorApicultor: 39,
  fuenteSuperficie: 'periodistica_max',
};

export function calculatePopulationStress(input: PopulationStressInput) {
  const isModified =
    input.apicultores !== DEFAULT_POPULATION_INPUT.apicultores ||
    input.colmenasPorApicultor !== DEFAULT_POPULATION_INPUT.colmenasPorApicultor ||
    input.fuenteSuperficie !== DEFAULT_POPULATION_INPUT.fuenteSuperficie;

  const colmenasEstimadas = input.apicultores * input.colmenasPorApicultor;
  const presupuestoAnio1 = 1623688;
  const costoPorApicultor = Math.round(presupuestoAnio1 / input.apicultores);
  const costoCampoPorApicultor = Math.round(174680 / input.apicultores);

  const superficieHa =
    input.fuenteSuperficie === 'siap'
      ? 19211.65
      : input.fuenteSuperficie === 'periodistica_min'
        ? 23000
        : 40000;

  const etiquetaSuperficie =
    input.fuenteSuperficie === 'siap'
      ? 'SIAP 2022 estatal (19,211.65 ha)'
      : input.fuenteSuperficie === 'periodistica_min'
        ? 'Rango mínimo citado (23,000 ha)'
        : 'Programa malatión 2026 citado (40,000 ha)';

  const haPorApicultor = Number((superficieHa / input.apicultores).toFixed(1));
  const colmenasPor100Ha = Number(((colmenasEstimadas / superficieHa) * 100).toFixed(1));

  const semaforo: SemaphoreStatus =
    input.fuenteSuperficie === 'siap' && input.apicultores === 227
      ? 'se_adapta'
      : input.colmenasPorApicultor < 25 || input.colmenasPorApicultor > 55
        ? 'se_adapta'
        : 'resiste';

  const formula = `Colmenas estimadas = ${input.apicultores} apicultores × ${input.colmenasPorApicultor} colmenas/apicultor = ${colmenasEstimadas.toLocaleString('es-MX')}. Costo Año 1 por apicultor = $1,623,688 ÷ ${input.apicultores} = $${costoPorApicultor.toLocaleString('es-MX')} (campo directo ~$${costoCampoPorApicultor.toLocaleString('es-MX')}). Densidad territorial = ${superficieHa.toLocaleString('es-MX')} ha ÷ ${input.apicultores} = ${haPorApicultor} ha/apicultor.`;

  return {
    isModified,
    colmenasEstimadas,
    costoPorApicultor,
    costoCampoPorApicultor,
    superficieHa,
    etiquetaSuperficie,
    haPorApicultor,
    colmenasPor100Ha,
    semaforo,
    formula,
    explicacion:
      'Estimación por orden de magnitud (no censo). La discrepancia de superficie (19,211.65 ha SIAP vs. 23,000–40,000 ha citadas) altera el denominador de exposición territorial y sigue pendiente de validación con Sefader/SIAP.',
  };
}

export function evaluateTocStress(
  activeScenarioIds: string[],
  scenarios: StressScenarioDef[]
) {
  const componentes: ('C1' | 'C2' | 'C3' | 'C4' | 'C5')[] = ['C1', 'C2', 'C3', 'C4', 'C5'];
  const statusByComp: Record<'C1' | 'C2' | 'C3' | 'C4' | 'C5', SemaphoreStatus> = {
    C1: 'resiste',
    C2: 'resiste',
    C3: 'resiste',
    C4: 'resiste',
    C5: 'resiste',
  };

  const active = scenarios.filter((s) => activeScenarioIds.includes(s.id));

  for (const comp of componentes) {
    let worst: SemaphoreStatus = 'resiste';
    for (const sc of active) {
      const impact = sc.impactoComponentes[comp];
      if (impact === 'se_rompe') {
        worst = 'se_rompe';
        break;
      }
      if (impact === 'se_adapta') {
        worst = 'se_adapta';
      }
    }
    statusByComp[comp] = worst;
  }

  const scoreMap: Record<SemaphoreStatus, number> = {
    resiste: 100,
    se_adapta: 65,
    se_rompe: 20,
  };

  const chartData = componentes.map((c) => {
    const resilienceScore =
      active.length === 0
        ? 100
        : Math.round(
            active.reduce((acc, sc) => acc + scoreMap[sc.impactoComponentes[c]], 0) / active.length
          );
    return {
      componente: c,
      nombre:
        c === 'C1'
          ? 'C1 Mediación'
          : c === 'C2'
            ? 'C2 Monitoreo (Núcleo)'
            : c === 'C3'
              ? 'C3 Certificación'
              : c === 'C4'
                ? 'C4 MIP'
                : 'C5 Comercial',
      resiliencia: resilienceScore,
      estado: statusByComp[c],
    };
  });

  const c2ResisteCount = scenarios.filter(
    (s) => s.impactoComponentes.C2 === 'resiste' || s.impactoComponentes.C2 === 'se_adapta'
  ).length;

  let semaforoGlobal: SemaphoreStatus = 'resiste';
  if (active.length > 0) {
    if (statusByComp.C2 === 'se_rompe' || statusByComp.C1 === 'se_rompe') {
      semaforoGlobal = 'se_rompe';
    } else if (
      Object.values(statusByComp).some((v) => v === 'se_rompe' || v === 'se_adapta')
    ) {
      semaforoGlobal = 'se_adapta';
    }
  }

  let explicacion =
    'Sin interruptores de estrés activos: todos los componentes en estado nominal de diseño.';
  if (active.length === 1 && active[0].id === 'E10_sin_comprador') {
    explicacion =
      'Escenario «Sin comprador con prima»: únicamente se rompe C5 (vínculo comercial condicional). C1 y C2 conservan su valor íntegro.';
  } else if (active.length > 0) {
    const rotos = componentes.filter((c) => statusByComp[c] === 'se_rompe');
    const adaptan = componentes.filter((c) => statusByComp[c] === 'se_adapta');
    explicacion = `Con ${active.length} escenario(s) activo(s): ${
      rotos.length > 0 ? `se rompen ${rotos.join(', ')}` : 'ningún componente se rompe por completo'
    }${adaptan.length > 0 ? `; se adaptan ${adaptan.join(', ')}` : ''}. Referencia del PDF: 8 de 10 resisten o se adaptan y el núcleo C2 resiste o se adapta en ${c2ResisteCount} de ${scenarios.length}.`;
  }

  return {
    isModified: active.length > 0,
    statusByComp,
    chartData,
    semaforoGlobal,
    explicacion,
    formula: `Regla de agregación por componente: si cualquier escenario activo rompe un componente = "Se rompe" (20 pts); si al menos uno lo tensiona sin romper = "Se adapta" (65 pts); si todos resisten = "Resiste" (100 pts).`,
  };
}

export interface PoaStressInput {
  recorteAnio1Pct: number;
  recorteAnio2Pct: number;
  recorteAnio3Pct: number;
}

export const DEFAULT_POA_INPUT: PoaStressInput = {
  recorteAnio1Pct: 0,
  recorteAnio2Pct: 0,
  recorteAnio3Pct: 0,
};

export function calculatePoaStress(input: PoaStressInput) {
  const isModified =
    input.recorteAnio1Pct > 0 || input.recorteAnio2Pct > 0 || input.recorteAnio3Pct > 0;

  const baseA1 = 1623688;
  const baseA2 = 1344391;
  const baseA3 = 571865;

  const dispA1 = Math.round(baseA1 * (1 - input.recorteAnio1Pct / 100));
  const dispA2 = Math.round(baseA2 * (1 - input.recorteAnio2Pct / 100));
  const dispA3 = Math.round(baseA3 * (1 - input.recorteAnio3Pct / 100));
  const totalDisp = dispA1 + dispA2 + dispA3;
  const totalBase = baseA1 + baseA2 + baseA3;

  // Actividades núcleo mínimo viable C1+C2 por año
  const nucleoA1 = 18000 + 47240 + 23620 + 23600; // ACT-02,04,05,06 campo C1+C2 = $112,460 + op mínima
  const nucleoA2 = 208822 + 128112; // ACT-12 + ACT-13 = $336,934 campo C1+C2
  const nucleoA3 = 121659 + 20094; // ACT-16 + ACT-17 = $141,753

  const maxRecorte = Math.max(input.recorteAnio1Pct, input.recorteAnio2Pct, input.recorteAnio3Pct);
  const semaforo: SemaphoreStatus =
    maxRecorte === 0 ? 'resiste' : maxRecorte <= 30 ? 'se_adapta' : 'se_rompe';

  return {
    isModified,
    totalBase,
    totalDisp,
    recorteTotalMxn: totalBase - totalDisp,
    anios: [
      { anio: 'Año 1', base: baseA1, disponible: dispA1, recortePct: input.recorteAnio1Pct, nucleoCampo: nucleoA1 },
      { anio: 'Año 2', base: baseA2, disponible: dispA2, recortePct: input.recorteAnio2Pct, nucleoCampo: nucleoA2 },
      { anio: 'Año 3', base: baseA3, disponible: dispA3, recortePct: input.recorteAnio3Pct, nucleoCampo: nucleoA3 },
    ],
    semaforo,
    formula: `Disponible Año N = Presupuesto Base × (1 − % Recorte). Priorización ante recorte: se protege el núcleo mínimo viable C1 + C2 (campo Año 1 $${nucleoA1.toLocaleString('es-MX')}, Año 2 $${nucleoA2.toLocaleString('es-MX')}, Año 3 $${nucleoA3.toLocaleString('es-MX')}) y se difieren formación C3/C4 y expansión.`,
    explicacion:
      maxRecorte === 0
        ? 'Sin recorte simulado. Año 2 mantiene ACT-19 en $0 (sin financiador) y Año 3 mantiene ACT-16 y ACT-18 en rojo.'
        : maxRecorte <= 30
          ? `Con recorte de hasta ${maxRecorte} %, el plan se adapta al núcleo mínimo viable C1 + C2, postergando talleres C3/C4 y reduciendo operación administrativa.`
          : `Un recorte superior al 30 % (${maxRecorte} %) compromete la operación administrativa mínima (ADM-01..03) y obliga a activar la puerta de pausa institucional.`,
  };
}

export function calculateCalendarStress(retrasoSemanas: number) {
  const isModified = retrasoSemanas > 0;
  // Corte base: 3 dic 2026
  const baseItems = [
    { id: 'CAMP-DIC', nombre: 'Campaña de floración (1–14 dic 2026)', holguraSemanas: 1, critico: true },
    { id: 'CFH-NOTA', nombre: 'CFH Foundation — Nota de concepto (22 dic 2026)', holguraSemanas: 2.5, critico: true },
    { id: 'MJV', nombre: 'Monarch Depot / MJV FIN-29 (31 ene 2027)', holguraSemanas: 8, critico: false },
    { id: 'CFH-FULL', nombre: 'CFH Foundation — Propuesta completa (15 feb 2027)', holguraSemanas: 10, critico: true },
    { id: 'AMANDA', nombre: 'Premio Amanda Rimoch FIN-26 (19 mar 2027)', holguraSemanas: 15, critico: false },
    { id: 'PPD-GEF', nombre: 'PPD-GEF Fase 8 (Corte 30 mar 2027)', holguraSemanas: 16, critico: true },
    { id: 'WHITLEY', nombre: 'Whitley Fund for Nature (Ciclo 2028)', holguraSemanas: 52, critico: true },
  ];

  const resultados = baseItems.map((item) => {
    const remanente = Number((item.holguraSemanas - retrasoSemanas).toFixed(1));
    const estado: SemaphoreStatus =
      remanente < 0 ? 'se_rompe' : remanente <= 2 ? 'se_adapta' : 'resiste';
    return { ...item, remanenteSemanas: remanente, estado };
  });

  const vencidos = resultados.filter((r) => r.estado === 'se_rompe').length;
  const semaforo: SemaphoreStatus =
    vencidos >= 2 ? 'se_rompe' : vencidos === 1 || retrasoSemanas >= 2 ? 'se_adapta' : 'resiste';

  return {
    isModified,
    retrasoSemanas,
    resultados,
    vencidos,
    semaforo,
    formula: `Holgura restante = Semanas hasta fecha límite desde 3 dic 2026 − ${retrasoSemanas} semanas de retraso simulado. Si < 0 = Ventana vencida (Se rompe); si ≤ 2 semanas = Riesgo crítico (Se adapta).`,
    explicacion:
      retrasoSemanas === 0
        ? 'Al 3 de diciembre de 2026, la Campaña de floración y CFH Foundation (22 dic) están en ventana crítica inmediata.'
        : `Un retraso de ${retrasoSemanas} semana(s) deja ${vencidos} entregable(s) fuera de fecha límite, afectando primero la campaña de floración y la nota de concepto de CFH.`,
  };
}

export interface FunnelStressInput {
  contactosIniciales: number;
  convPrimeraDonacionPct: number;
  retencionSegundaPct: number;
  incrementoRecurrentePct: number;
  recomendacionPct: number;
  donantesA: number;
  donantesB: number;
  donantesC: number;
}

export const DEFAULT_FUNNEL_INPUT: FunnelStressInput = {
  contactosIniciales: 200,
  convPrimeraDonacionPct: 15,
  retencionSegundaPct: 40,
  incrementoRecurrentePct: 25,
  recomendacionPct: 20,
  donantesA: 5,
  donantesB: 20,
  donantesC: 15,
};

export function calculateFunnelStress(input: FunnelStressInput) {
  const isModified =
    input.contactosIniciales !== DEFAULT_FUNNEL_INPUT.contactosIniciales ||
    input.convPrimeraDonacionPct !== DEFAULT_FUNNEL_INPUT.convPrimeraDonacionPct ||
    input.retencionSegundaPct !== DEFAULT_FUNNEL_INPUT.retencionSegundaPct ||
    input.incrementoRecurrentePct !== DEFAULT_FUNNEL_INPUT.incrementoRecurrentePct ||
    input.recomendacionPct !== DEFAULT_FUNNEL_INPUT.recomendacionPct ||
    input.donantesA !== DEFAULT_FUNNEL_INPUT.donantesA ||
    input.donantesB !== DEFAULT_FUNNEL_INPUT.donantesB ||
    input.donantesC !== DEFAULT_FUNNEL_INPUT.donantesC;

  const etapa1 = input.contactosIniciales;
  const etapa2 = Math.round(etapa1 * (input.convPrimeraDonacionPct / 100));
  const etapa3 = Math.round(etapa2 * (input.retencionSegundaPct / 100));
  const etapa4 = Math.round(etapa3 * (input.incrementoRecurrentePct / 100));
  const etapa5Referidos = Math.round(etapa3 * (input.recomendacionPct / 100));

  // Hipótesis de montos del PDF: A = $5,000 única; B = $250/mes * 12 = $3,000/año; C = $1,000 única
  const ingresoPersonaA = input.donantesA * 5000;
  const ingresoPersonaB = input.donantesB * 250 * 12;
  const ingresoPersonaC = input.donantesC * 1000;
  const totalHipotesisPersonas = ingresoPersonaA + ingresoPersonaB + ingresoPersonaC;

  // Ajuste por multiplicador de conversión del embudo respecto al base (15% * 40%)
  const factorEmbudo =
    (input.convPrimeraDonacionPct / 15) * (0.7 + 0.3 * (input.retencionSegundaPct / 40));
  const ingresoProyectadoHipotesis = Math.round(totalHipotesisPersonas * factorEmbudo);
  const brechaObjetivo = 394286;
  const coberturaBrechaPct = Number(((ingresoProyectadoHipotesis / brechaObjetivo) * 100).toFixed(1));

  const semaforo: SemaphoreStatus =
    coberturaBrechaPct >= 80 ? 'resiste' : coberturaBrechaPct >= 35 ? 'se_adapta' : 'se_rompe';

  return {
    isModified,
    embudo: [
      { etapa: '1. Atracción', cantidad: etapa1 },
      { etapa: '2. Convencimiento', cantidad: etapa2 },
      { etapa: '3. Retención', cantidad: etapa3 },
      { etapa: '4. Incremento', cantidad: etapa4 },
      { etapa: '5. Recomendación (referidos)', cantidad: etapa5Referidos },
    ],
    ingresoPersonaA,
    ingresoPersonaB,
    ingresoPersonaC,
    ingresoProyectadoHipotesis,
    brechaObjetivo,
    coberturaBrechaPct,
    semaforo,
    formula: `HIPÓTESIS: Ingreso base personas = (${input.donantesA} × $5,000) + (${input.donantesB} × $250/mes × 12) + (${input.donantesC} × $1,000) = $${totalHipotesisPersonas.toLocaleString('es-MX')} × factor embudo (${factorEmbudo.toFixed(2)}) = $${ingresoProyectadoHipotesis.toLocaleString('es-MX')} frente a brecha de $394,286.`,
    explicacion: `Escenario hipotético (NO es dato medido): cubriría ${coberturaBrechaPct}% de la brecha de $394,286. La hoja real de donantes individuales tiene $0 y 0 registros al 3 de diciembre de 2026.`,
  };
}

// ============================================================================
// CONSOLA DE ESTRÉS CONFIGURABLE (36 MESES) — MOTOR INDEPENDIENTE
// ============================================================================

export type ShockOperation =
  | 'ninguno'
  | 'reducir_ingreso'
  | 'retrasar_ingreso'
  | 'aumentar_gasto'
  | 'gasto_extraordinario'
  | 'aumentar_demanda';

export type ShockDimension = 'ninguno' | 'ingreso' | 'gasto' | 'tiempo' | 'demanda';
export type ShockUnit = 'pct' | 'mxn' | 'meses';

export type IncomeTargetId =
  | 'whitley_a1'
  | 'rufford_a1'
  | 'global_eba_a1'
  | 'mip_paquete'
  | 'rufford_paquete'
  | 'global_eba_paquete'
  | 'rufford_total'
  | 'global_eba_total'
  | 'todas_fuentes';

export type ExpenseTargetId =
  | 'plan_total'
  | 'operacion_admin'
  | 'oe3_mip'
  | 'procuracion_comunicacion'
  | 'meal_evaluacion'
  | 'nucleo_campo'
  | 'oe2_monitoreo'
  | 'oe1_mediacion'
  | 'act_02'
  | 'act_04'
  | 'act_05'
  | 'act_06'
  | 'act_12'
  | 'act_13'
  | 'act_16'
  | 'act_17';

export type ConsoleTargetLineId = IncomeTargetId | ExpenseTargetId;

export interface ConsoleShockConfig {
  operacion: ShockOperation;
  dimension: ShockDimension;
  lineaObjetivo: ConsoleTargetLineId;
  unidad: ShockUnit;
  monto: number;
  mesInicio: number;
  duracionMeses: number;
  permanente: boolean;
}

export interface ConsoleLeversConfig {
  recorteRubroLinea: ExpenseTargetId;
  recorteRubroPct: number;
  recorteRubroMesInicio: number;
  pausaNucleoActividad: ExpenseTargetId;
  pausaNucleoPct: number;
  pausaNucleoMesInicio: number;
  procuracionMonto: number;
  procuracionMesesGestion: number;
}

export const DEFAULT_SHOCK_CONFIG: ConsoleShockConfig = {
  operacion: 'ninguno',
  dimension: 'ninguno',
  lineaObjetivo: 'whitley_a1',
  unidad: 'pct',
  monto: 0,
  mesInicio: 1,
  duracionMeses: 12,
  permanente: true,
};

export const DEFAULT_LEVERS_CONFIG: ConsoleLeversConfig = {
  recorteRubroLinea: 'operacion_admin',
  recorteRubroPct: 0,
  recorteRubroMesInicio: 1,
  pausaNucleoActividad: 'act_06',
  pausaNucleoPct: 0,
  pausaNucleoMesInicio: 1,
  procuracionMonto: 0,
  procuracionMesesGestion: 3,
};

export interface SourceStatusRecord {
  id: string;
  fuente: string;
  periodo: string;
  solicitadoOAsignacionMxn: number;
  confirmadoEnPlanMxn: number;
  recibidoMxn: number;
  restriccion: string;
  naturaleza: string;
  esHipotesis?: boolean;
}

export const CONSOLE_SOURCE_STATUS_TABLE: SourceStatusRecord[] = [
  {
    id: 'whitley_a1',
    fuente: 'Whitley Fund for Nature',
    periodo: 'Año 1 (mes 1 en modelo)',
    solicitadoOAsignacionMxn: 1285825,
    confirmadoEnPlanMxn: 1285825,
    recibidoMxn: 0,
    restriccion: 'Restringido al plan Año 1 (asignación de planeación)',
    naturaleza: 'Asignación de planeación (convocatoria 2027 cerró 30 oct 2026; ciclo 2028). No confirmado por financiador.',
  },
  {
    id: 'global_eba_a1',
    fuente: 'Global EbA Fund (Año 1)',
    periodo: 'Año 1 (mes 1 en modelo)',
    solicitadoOAsignacionMxn: 80460,
    confirmadoEnPlanMxn: 80460,
    recibidoMxn: 0,
    restriccion: 'Restringido a proyecto (alerta elegibilidad México y doble conteo)',
    naturaleza: 'Confirmado en plan; pendiente de convenio y desembolso.',
  },
  {
    id: 'rufford_a1',
    fuente: 'The Rufford Foundation (Año 1)',
    periodo: 'Año 1 (mes 1 en modelo)',
    solicitadoOAsignacionMxn: 35828,
    confirmadoEnPlanMxn: 35828,
    recibidoMxn: 0,
    restriccion: 'Restringido a proyecto (alerta doble conteo con paquete Años 2–3)',
    naturaleza: 'Confirmado en plan; pendiente de convenio y desembolso.',
  },
  {
    id: 'mip_paquete',
    fuente: 'Subvención Proyecto MIP en Mango (50 %)',
    periodo: 'Años 2–3 (mes 13 y mes 25 proporcional)',
    solicitadoOAsignacionMxn: 2696840,
    confirmadoEnPlanMxn: 1348420,
    recibidoMxn: 0,
    restriccion: 'Restringido a Proyecto MIP 18 meses (OE1–OE3, 2 CFR 200)',
    naturaleza: 'Otorgado al 50 % en plan ($1,039,719 Año 2 / $308,701 Año 3); sin caja recibida.',
  },
  {
    id: 'global_eba_paquete',
    fuente: 'Global EbA Fund (Paquete Años 2–3)',
    periodo: 'Años 2–3 (mes 13 y mes 25 proporcional)',
    solicitadoOAsignacionMxn: 250000,
    confirmadoEnPlanMxn: 250000,
    recibidoMxn: 0,
    restriccion: 'Restringido a paquete MIP (alerta elegibilidad México y doble conteo $395,125)',
    naturaleza: 'Incluido en paquete Años 2–3 ($192,767 Año 2 / $57,233 Año 3).',
  },
  {
    id: 'rufford_paquete',
    fuente: 'The Rufford Foundation (Paquete Años 2–3)',
    periodo: 'Años 2–3 (mes 13 y mes 25 proporcional)',
    solicitadoOAsignacionMxn: 145125,
    confirmadoEnPlanMxn: 145125,
    recibidoMxn: 0,
    restriccion: 'Restringido a paquete MIP (alerta doble conteo $395,125)',
    naturaleza: 'Incluido en paquete Años 2–3 ($111,905 Año 2 / $33,220 Año 3).',
  },
  {
    id: 'buyer_personas',
    fuente: 'Buyer personas / donantes por obtener (Brecha)',
    periodo: 'Años 1 y 3 (embudo base hipótesis $100,000)',
    solicitadoOAsignacionMxn: 394286,
    confirmadoEnPlanMxn: 0,
    recibidoMxn: 0,
    restriccion: 'No restringido (uso libre si se capta; hoja real en $0)',
    naturaleza: 'Hipótesis no confirmada para cubrir brecha de $394,286 ($221,575 Año 1 + $172,711 Año 3).',
    esHipotesis: true,
  },
];

export const CONSOLE_INCOME_TARGETS: { id: IncomeTargetId; label: string; montoPlan: number }[] = [
  { id: 'whitley_a1', label: 'Whitley Fund for Nature (Año 1 · $1,285,825 · planeación)', montoPlan: 1285825 },
  { id: 'rufford_a1', label: 'Rufford (Año 1 · $35,828)', montoPlan: 35828 },
  { id: 'global_eba_a1', label: 'Global EbA (Año 1 · $80,460)', montoPlan: 80460 },
  { id: 'mip_paquete', label: 'Subvención MIP en Mango 50 % (Años 2–3 · $1,348,420)', montoPlan: 1348420 },
  { id: 'rufford_paquete', label: 'Rufford (Paquete Años 2–3 · $145,125)', montoPlan: 145125 },
  { id: 'global_eba_paquete', label: 'Global EbA (Paquete Años 2–3 · $250,000)', montoPlan: 250000 },
  { id: 'rufford_total', label: 'Rufford combinado (Año 1 + Años 2–3 · $180,953)', montoPlan: 180953 },
  { id: 'global_eba_total', label: 'Global EbA combinado (Año 1 + Años 2–3 · $330,460)', montoPlan: 330460 },
  { id: 'todas_fuentes', label: 'Todas las fuentes confirmadas en plan ($3,145,658)', montoPlan: 3145658 },
];

export const CONSOLE_EXPENSE_TARGETS: {
  id: ExpenseTargetId;
  label: string;
  grupo: 'General' | 'No núcleo' | 'Núcleo de campo';
  monto3Anios: number;
  descripcionImpacto: string;
}[] = [
  {
    id: 'plan_total',
    label: 'Gasto total del plan 2026–2028 ($3,539,944)',
    grupo: 'General',
    monto3Anios: 3539944,
    descripcionImpacto: 'Impacto proporcional sobre operación y actividades del plan.',
  },
  {
    id: 'operacion_admin',
    label: 'Operación administrativa e indirectos (ADM-01/02/03 · $2,586,188)',
    grupo: 'No núcleo',
    monto3Anios: 2586188,
    descripcionImpacto: 'Reduce nómina administrativa, estructura operativa e indirectos institucionales.',
  },
  {
    id: 'oe3_mip',
    label: 'OE3 · Certificación y MIP en mango (ACT-08, ACT-14 · $248,937)',
    grupo: 'No núcleo',
    monto3Anios: 248937,
    descripcionImpacto: 'Posterga escuelas de campo, parcelas demostrativas y talleres técnicos MIP.',
  },
  {
    id: 'procuracion_comunicacion',
    label: 'Procuración, comunicación y continuidad (ACT-09–11, ACT-15, ACT-18 · $113,672)',
    grupo: 'No núcleo',
    monto3Anios: 113672,
    descripcionImpacto: 'Reduce capacitación interna, gestión adaptativa semestral y estudio de réplica.',
  },
  {
    id: 'meal_evaluacion',
    label: 'MEAL · Evaluación externa y documentación final (ACT-17 · $20,094)',
    grupo: 'Núcleo de campo',
    monto3Anios: 20094,
    descripcionImpacto: 'Afecta la evaluación externa y documentación de lecciones aprendidas en Año 3.',
  },
  {
    id: 'nucleo_campo',
    label: 'Núcleo de campo completo OE1 + OE2 + MEAL ($591,147)',
    grupo: 'Núcleo de campo',
    monto3Anios: 591147,
    descripcionImpacto: 'Compromete mediación territorial, monitoreo de incidentes y línea base.',
  },
  {
    id: 'oe2_monitoreo',
    label: 'OE2 · Monitoreo y registro (ACT-02, 05, 12, 16 · $372,101)',
    grupo: 'Núcleo de campo',
    monto3Anios: 372101,
    descripcionImpacto: 'Detiene protocolo de consentimiento, línea base y monitoreo en floración dic–mar.',
  },
  {
    id: 'oe1_mediacion',
    label: 'OE1 · Mediación territorial (ACT-04, 06, 13 · $198,952)',
    grupo: 'Núcleo de campo',
    monto3Anios: 198952,
    descripcionImpacto: 'Suspende consultas exploratorias, mesa multiactor y seguimiento de acuerdos.',
  },
  {
    id: 'act_02',
    label: 'ACT-02 · Consentimiento informado e instrumentos (Año 1 · $18,000)',
    grupo: 'Núcleo de campo',
    monto3Anios: 18000,
    descripcionImpacto: 'Deja sin protocolo de consentimiento y resguardo de identidad en campo.',
  },
  {
    id: 'act_04',
    label: 'ACT-04 · Entrevistas exploratorias y consulta (Año 1 · $47,240)',
    grupo: 'Núcleo de campo',
    monto3Anios: 47240,
    descripcionImpacto: 'Cancela las 12–18 entrevistas de consulta previa en los 5 municipios.',
  },
  {
    id: 'act_05',
    label: 'ACT-05 · Variables y levantamiento de línea base (Año 1 · $23,620)',
    grupo: 'Núcleo de campo',
    monto3Anios: 23620,
    descripcionImpacto: 'Impide levantar la línea base de gobernanza y exposición apícola.',
  },
  {
    id: 'act_06',
    label: 'ACT-06 · Mesa multiactor: instalación y ciclo (Año 1 · $23,600)',
    grupo: 'Núcleo de campo',
    monto3Anios: 23600,
    descripcionImpacto: 'Pausa la instalación de la mesa de diálogo entre apicultores y productores de mango.',
  },
  {
    id: 'act_12',
    label: 'ACT-12 · Operación continua del registro (Año 2 · $208,822)',
    grupo: 'Núcleo de campo',
    monto3Anios: 208822,
    descripcionImpacto: 'Interrumpe el registro de incidentes durante la temporada crítica dic–mar.',
  },
  {
    id: 'act_13',
    label: 'ACT-13 · Mesas de coordinación y acuerdos (Año 2 · $128,112)',
    grupo: 'Núcleo de campo',
    monto3Anios: 128112,
    descripcionImpacto: 'Suspende sesiones y seguimiento de acuerdos voluntarios en Año 2.',
  },
  {
    id: 'act_16',
    label: 'ACT-16 · Consolidación del registro y protocolos (Año 3 · $121,659)',
    grupo: 'Núcleo de campo',
    monto3Anios: 121659,
    descripcionImpacto: 'Deja sin cierre y consolidación la base histórica de incidentes (actualmente sin financiador).',
  },
  {
    id: 'act_17',
    label: 'ACT-17 · Evaluación externa y documentación (Año 3 · $20,094)',
    grupo: 'Núcleo de campo',
    monto3Anios: 20094,
    descripcionImpacto: 'Elimina la evaluación externa independiente de cierre del ciclo.',
  },
];

// Desglose anual exacto por líneas atómicas que suman exactamente $1,623,688 / $1,344,391 / $571,865
type AtomicExpenseKey =
  | 'adm_01'
  | 'adm_02'
  | 'adm_03'
  | 'act_08'
  | 'act_14'
  | 'act_09_11'
  | 'act_15'
  | 'act_18'
  | 'act_17'
  | 'act_02'
  | 'act_05'
  | 'act_12'
  | 'act_16'
  | 'act_04'
  | 'act_06'
  | 'act_13';

const ANNUAL_ATOMIC_EXPENSES: Record<1 | 2 | 3, Partial<Record<AtomicExpenseKey, number>>> = {
  1: {
    act_02: 18000,
    act_04: 47240,
    act_05: 23620,
    act_06: 23600,
    act_08: 23600,
    act_09_11: 38620,
    adm_01: 1449008,
  },
  2: {
    act_12: 208822,
    act_13: 128112,
    act_14: 225337,
    act_15: 24000,
    adm_02: 758120,
  },
  3: {
    act_16: 121659,
    act_17: 20094,
    act_18: 51052,
    adm_03: 379060,
  },
};

const EXPENSE_TARGET_TO_ATOMICS: Record<ExpenseTargetId, AtomicExpenseKey[]> = {
  plan_total: [
    'adm_01',
    'adm_02',
    'adm_03',
    'act_08',
    'act_14',
    'act_09_11',
    'act_15',
    'act_18',
    'act_17',
    'act_02',
    'act_05',
    'act_12',
    'act_16',
    'act_04',
    'act_06',
    'act_13',
  ],
  operacion_admin: ['adm_01', 'adm_02', 'adm_03'],
  oe3_mip: ['act_08', 'act_14'],
  procuracion_comunicacion: ['act_09_11', 'act_15', 'act_18'],
  meal_evaluacion: ['act_17'],
  nucleo_campo: ['act_02', 'act_04', 'act_05', 'act_06', 'act_12', 'act_13', 'act_16', 'act_17'],
  oe2_monitoreo: ['act_02', 'act_05', 'act_12', 'act_16'],
  oe1_mediacion: ['act_04', 'act_06', 'act_13'],
  act_02: ['act_02'],
  act_04: ['act_04'],
  act_05: ['act_05'],
  act_06: ['act_06'],
  act_12: ['act_12'],
  act_13: ['act_13'],
  act_16: ['act_16'],
  act_17: ['act_17'],
};

interface InflowEvent {
  sourceId: Exclude<IncomeTargetId, 'rufford_total' | 'global_eba_total' | 'todas_fuentes'>;
  month: number;
  amount: number;
}

const RATIO_A2 = 1344391 / 1743545;
const RATIO_A3 = 399154 / 1743545;

function getBaselineInflowEvents(): InflowEvent[] {
  return [
    { sourceId: 'whitley_a1', month: 1, amount: 1285825 },
    { sourceId: 'rufford_a1', month: 1, amount: 35828 },
    { sourceId: 'global_eba_a1', month: 1, amount: 80460 },
    { sourceId: 'mip_paquete', month: 13, amount: 1348420 * RATIO_A2 },
    { sourceId: 'rufford_paquete', month: 13, amount: 145125 * RATIO_A2 },
    { sourceId: 'global_eba_paquete', month: 13, amount: 250000 * RATIO_A2 },
    { sourceId: 'mip_paquete', month: 25, amount: 1348420 * RATIO_A3 },
    { sourceId: 'rufford_paquete', month: 25, amount: 145125 * RATIO_A3 },
    { sourceId: 'global_eba_paquete', month: 25, amount: 250000 * RATIO_A3 },
  ];
}

function matchesIncomeTarget(
  sourceId: InflowEvent['sourceId'],
  target: ConsoleTargetLineId
): boolean {
  if (target === 'todas_fuentes') return true;
  if (target === 'rufford_total') return sourceId === 'rufford_a1' || sourceId === 'rufford_paquete';
  if (target === 'global_eba_total') {
    return sourceId === 'global_eba_a1' || sourceId === 'global_eba_paquete';
  }
  return sourceId === target;
}

function isMonthInShockWindow(month: number, shock: ConsoleShockConfig): boolean {
  if (month < shock.mesInicio) return false;
  if (shock.permanente) return month <= 36;
  const dur = Math.max(1, Math.round(shock.duracionMeses));
  return month < shock.mesInicio + dur && month <= 36;
}

export interface MonthlyCashflowRow {
  mes: number;
  anio: 1 | 2 | 3;
  ingresoOriginal: number;
  ingresoEscenario: number;
  gastoOriginal: number;
  gastoEscenario: number;
  saldoAcumOriginal: number;
  saldoAcumEscenario: number;
}

export interface PriorityCutItem {
  id: string;
  orden: number;
  rubro: string;
  categoria: 'No núcleo' | 'Núcleo de campo (protegido al final)';
  actividades: string;
  presupuestoEscenario: number;
  montoRecortado: number;
  montoFinanciado: number;
  estado: 'Protegido' | 'Reducción parcial' | 'Sin financiamiento';
}

export interface ConsoleStressResult {
  isModified: boolean;
  brechaOriginal: number;
  brechaNueva: number;
  diferenciaBrecha: number;
  mesCriticoOriginal: number | null;
  mesCriticoNuevo: number | null;
  saldoMinimoOriginal: number;
  mesSaldoMinimoOriginal: number;
  saldoMinimoEscenario: number;
  mesSaldoMinimoEscenario: number;
  ingresosTotalesOriginal: number;
  ingresosTotalesEscenario: number;
  gastosTotalesOriginal: number;
  gastosTotalesEscenario: number;
  semaforoOriginal: SemaphoreStatus;
  semaforoNuevo: SemaphoreStatus;
  reglaSemaforoTexto: string;
  flujoMensual: MonthlyCashflowRow[];
  impactosOrdenados: PriorityCutItem[];
  palancasResumen: {
    rubroLiberadoMxn: number;
    rubroImpactoTexto: string;
    nucleoLiberadoMxn: number;
    nucleoImpactoTexto: string;
    procuracionIngresoMxn: number;
    procuracionCostoMxn: number;
    procuracionMesIngreso: number | null;
  };
  notasActivas: string[];
}

function getConsoleSemaphore(brecha: number, mesCritico: number | null): SemaphoreStatus {
  const b = Math.round(brecha);
  if ((mesCritico !== null && mesCritico <= 6) || b > 3539944 * 0.25) {
    return 'se_rompe';
  }
  if (b > 0 || (mesCritico !== null && mesCritico > 6)) {
    return 'se_adapta';
  }
  return 'resiste';
}

export function calculateStressConsole(
  shock1: ConsoleShockConfig,
  shock2: ConsoleShockConfig,
  levers: ConsoleLeversConfig
): ConsoleStressResult {
  const shocks = [shock1, shock2];
  const isModified =
    shocks.some((s) => s.operacion !== 'ninguno' && s.monto > 0) ||
    levers.recorteRubroPct > 0 ||
    levers.pausaNucleoPct > 0 ||
    levers.procuracionMonto > 0;

  // 1. Ingresos base y tras choques
  const baseEvents = getBaselineInflowEvents();
  const scenarioEvents: InflowEvent[] = baseEvents.map((ev) => ({ ...ev }));

  for (const s of shocks) {
    if (s.operacion === 'ninguno' || s.monto <= 0) continue;

    if (s.operacion === 'retrasar_ingreso') {
      const delay = Math.max(0, Math.round(s.monto));
      for (const ev of scenarioEvents) {
        if (matchesIncomeTarget(ev.sourceId, s.lineaObjetivo) && isMonthInShockWindow(ev.month, s)) {
          ev.month = ev.month + delay;
        }
      }
    } else if (s.operacion === 'reducir_ingreso') {
      const matched = scenarioEvents.filter(
        (ev) => matchesIncomeTarget(ev.sourceId, s.lineaObjetivo) && isMonthInShockWindow(ev.month, s)
      );
      if (s.unidad === 'pct') {
        const pct = Math.min(100, Math.max(0, s.monto));
        for (const ev of matched) {
          ev.amount = Math.max(0, ev.amount * (1 - pct / 100));
        }
      } else {
        // Reducción en pesos FIFO sobre los desembolsos en ventana
        let remainingToCut = Math.max(0, s.monto);
        matched.sort((a, b) => a.month - b.month);
        for (const ev of matched) {
          if (remainingToCut <= 0) break;
          const cut = Math.min(ev.amount, remainingToCut);
          ev.amount -= cut;
          remainingToCut -= cut;
        }
      }
    }
  }

  // Palanca 3: Acelerar procuración de buyer personas / donantes (tope $394,286; entra tras meses de gestión)
  const procMonto = Math.min(394286, Math.max(0, levers.procuracionMonto));
  const procMesesGestion = Math.max(0, Math.min(24, Math.round(levers.procuracionMesesGestion)));
  const procMesIngreso = procMonto > 0 ? Math.min(36, 1 + procMesesGestion) : null;
  // Costo operativo visible de campaña y seguimiento: 10 % del monto gestionado distribuido en los meses de gestión
  const procCostoTotal = procMonto > 0 ? Math.round(procMonto * 0.1) : 0;

  // 2. Gastos mensuales atómicos por los 36 meses
  const baseIngresoMes = new Array<number>(37).fill(0);
  const escIngresoMes = new Array<number>(37).fill(0);
  const baseGastoMes = new Array<number>(37).fill(0);
  const escGastoMes = new Array<number>(37).fill(0);

  for (const ev of baseEvents) {
    if (ev.month >= 1 && ev.month <= 36) baseIngresoMes[ev.month] += ev.amount;
  }
  for (const ev of scenarioEvents) {
    if (ev.month >= 1 && ev.month <= 36) escIngresoMes[ev.month] += ev.amount;
  }
  if (procMonto > 0 && procMesIngreso !== null && procMesIngreso >= 1 && procMesIngreso <= 36) {
    escIngresoMes[procMesIngreso] += procMonto;
  }

  // Acumulado de presupuesto por cada clave atómica en el escenario (para el desglose de prioridades)
  const atomicTotalScenario: Record<AtomicExpenseKey, number> = {
    adm_01: 0,
    adm_02: 0,
    adm_03: 0,
    act_08: 0,
    act_14: 0,
    act_09_11: 0,
    act_15: 0,
    act_18: 0,
    act_17: 0,
    act_02: 0,
    act_05: 0,
    act_12: 0,
    act_16: 0,
    act_04: 0,
    act_06: 0,
    act_13: 0,
  };

  let rubroLiberadoMxn = 0;
  let nucleoLiberadoMxn = 0;
  let extraNoNucleoCosto = procCostoTotal;
  let extraShockNoNucleo = 0;
  let extraShockNucleo = 0;

  const rubroAtomics = new Set(EXPENSE_TARGET_TO_ATOMICS[levers.recorteRubroLinea] ?? []);
  const nucleoAtomics = new Set(EXPENSE_TARGET_TO_ATOMICS[levers.pausaNucleoActividad] ?? []);

  for (let m = 1; m <= 36; m++) {
    const anio: 1 | 2 | 3 = m <= 12 ? 1 : m <= 24 ? 2 : 3;
    const yearMap = ANNUAL_ATOMIC_EXPENSES[anio];

    // Gasto base mensual por átomo
    const monthAtomics: Partial<Record<AtomicExpenseKey, number>> = {};
    let monthBaseSum = 0;
    for (const [k, annualVal] of Object.entries(yearMap) as [AtomicExpenseKey, number][]) {
      const val = annualVal / 12;
      monthAtomics[k] = val;
      monthBaseSum += val;
    }
    baseGastoMes[m] = monthBaseSum;

    // Clonar para escenario
    const monthEscAtomics: Partial<Record<AtomicExpenseKey, number>> = { ...monthAtomics };

    // Aplicar choques de gasto y demanda
    for (const s of shocks) {
      if (s.operacion === 'ninguno' || s.monto <= 0) continue;

      if (s.operacion === 'aumentar_gasto' && isMonthInShockWindow(m, s)) {
        const targetKeys = EXPENSE_TARGET_TO_ATOMICS[s.lineaObjetivo as ExpenseTargetId] ?? [];
        const activeKeysInYear = targetKeys.filter((k) => (monthAtomics[k] ?? 0) > 0);
        const yearTargetMonthlySum = activeKeysInYear.reduce(
          (acc, k) => acc + (monthAtomics[k] ?? 0),
          0
        );
        if (s.unidad === 'pct') {
          for (const k of activeKeysInYear) {
            const add = (monthAtomics[k] ?? 0) * (s.monto / 100);
            monthEscAtomics[k] = (monthEscAtomics[k] ?? 0) + add;
          }
        } else {
          // Aumento en pesos mensuales distribuido proporcionalmente entre las líneas del rubro activo en ese año
          if (yearTargetMonthlySum > 0) {
            for (const k of activeKeysInYear) {
              const weight = (monthAtomics[k] ?? 0) / yearTargetMonthlySum;
              monthEscAtomics[k] = (monthEscAtomics[k] ?? 0) + s.monto * weight;
            }
          } else {
            extraShockNoNucleo += s.monto;
          }
        }
      } else if (s.operacion === 'gasto_extraordinario' && m === s.mesInicio) {
        const targetKeys = EXPENSE_TARGET_TO_ATOMICS[s.lineaObjetivo as ExpenseTargetId] ?? [];
        const activeKeysInYear = targetKeys.filter((k) => (monthAtomics[k] ?? 0) > 0);
        const yearTargetAnnualSum = activeKeysInYear.reduce(
          (acc, k) => acc + (monthAtomics[k] ?? 0) * 12,
          0
        );
        const extraAmt =
          s.unidad === 'pct' ? yearTargetAnnualSum * (s.monto / 100) : Math.max(0, s.monto);

        if (activeKeysInYear.length > 0 && yearTargetAnnualSum > 0) {
          for (const k of activeKeysInYear) {
            const weight = ((monthAtomics[k] ?? 0) * 12) / yearTargetAnnualSum;
            monthEscAtomics[k] = (monthEscAtomics[k] ?? 0) + extraAmt * weight;
          }
        } else {
          extraShockNoNucleo += extraAmt;
        }
      } else if (s.operacion === 'aumentar_demanda' && isMonthInShockWindow(m, s)) {
        const targetKeys = EXPENSE_TARGET_TO_ATOMICS[s.lineaObjetivo as ExpenseTargetId] ?? [];
        const activeKeysInYear = targetKeys.filter((k) => (monthAtomics[k] ?? 0) > 0);
        const fallbackNucleo = EXPENSE_TARGET_TO_ATOMICS.nucleo_campo.filter(
          (k) => (monthAtomics[k] ?? 0) > 0
        );
        const keysToScale = activeKeysInYear.length > 0 ? activeKeysInYear : fallbackNucleo;
        for (const k of keysToScale) {
          const add = (monthAtomics[k] ?? 0) * (s.monto / 100);
          monthEscAtomics[k] = (monthEscAtomics[k] ?? 0) + add;
          extraShockNucleo += 0; // ya sumado en monthEscAtomics[k]
        }
      }
    }

    // Aplicar palanca 1: recorte % de rubro desde recorteRubroMesInicio
    if (levers.recorteRubroPct > 0 && m >= levers.recorteRubroMesInicio) {
      const pct = Math.min(100, Math.max(0, levers.recorteRubroPct)) / 100;
      for (const k of rubroAtomics) {
        if ((monthEscAtomics[k] ?? 0) > 0) {
          const cut = (monthEscAtomics[k] ?? 0) * pct;
          monthEscAtomics[k] = Math.max(0, (monthEscAtomics[k] ?? 0) - cut);
          rubroLiberadoMxn += cut;
        }
      }
    }

    // Aplicar palanca 2: pausa / reducción % de actividad núcleo desde pausaNucleoMesInicio
    if (levers.pausaNucleoPct > 0 && m >= levers.pausaNucleoMesInicio) {
      const pct = Math.min(100, Math.max(0, levers.pausaNucleoPct)) / 100;
      for (const k of nucleoAtomics) {
        if ((monthEscAtomics[k] ?? 0) > 0) {
          const cut = (monthEscAtomics[k] ?? 0) * pct;
          monthEscAtomics[k] = Math.max(0, (monthEscAtomics[k] ?? 0) - cut);
          nucleoLiberadoMxn += cut;
        }
      }
    }

    // Costo operativo de procuración (palanca 3) distribuido durante los meses de gestión (mes 1..mesesGestion)
    let procMonthlyCost = 0;
    if (procCostoTotal > 0) {
      const span = Math.max(1, procMesesGestion);
      if (m <= span && m <= 36) {
        procMonthlyCost = procCostoTotal / Math.min(36, span);
      }
    }

    let monthEscSum = procMonthlyCost;
    for (const [k, val] of Object.entries(monthEscAtomics) as [AtomicExpenseKey, number][]) {
      monthEscSum += val;
      atomicTotalScenario[k] += val;
    }
    escGastoMes[m] = monthEscSum;
  }

  // Si hubo gasto sin línea activa en ese año (edge case), se ajusta arriba en extraShockNoNucleo
  if (extraShockNoNucleo > 0) {
    extraNoNucleoCosto += extraShockNoNucleo;
  }

  // 3. Flujo acumulado 36 meses
  const flujoMensual: MonthlyCashflowRow[] = [];
  let acumOrig = 0;
  let acumEsc = 0;
  let mesCriticoOriginal: number | null = null;
  let mesCriticoNuevo: number | null = null;
  let saldoMinimoOriginal = Infinity;
  let mesSaldoMinimoOriginal = 1;
  let saldoMinimoEscenario = Infinity;
  let mesSaldoMinimoEscenario = 1;
  let ingresosTotalesOriginal = 0;
  let ingresosTotalesEscenario = 0;
  let gastosTotalesOriginal = 0;
  let gastosTotalesEscenario = 0;

  for (let m = 1; m <= 36; m++) {
    const anio: 1 | 2 | 3 = m <= 12 ? 1 : m <= 24 ? 2 : 3;
    const iOrig = baseIngresoMes[m];
    const iEsc = escIngresoMes[m];
    const gOrig = baseGastoMes[m];
    const gEsc = escGastoMes[m];

    ingresosTotalesOriginal += iOrig;
    ingresosTotalesEscenario += iEsc;
    gastosTotalesOriginal += gOrig;
    gastosTotalesEscenario += gEsc;

    acumOrig += iOrig - gOrig;
    acumEsc += iEsc - gEsc;

    if (mesCriticoOriginal === null && acumOrig < -0.01) mesCriticoOriginal = m;
    if (mesCriticoNuevo === null && acumEsc < -0.01) mesCriticoNuevo = m;

    if (acumOrig < saldoMinimoOriginal) {
      saldoMinimoOriginal = acumOrig;
      mesSaldoMinimoOriginal = m;
    }
    if (acumEsc < saldoMinimoEscenario) {
      saldoMinimoEscenario = acumEsc;
      mesSaldoMinimoEscenario = m;
    }

    flujoMensual.push({
      mes: m,
      anio,
      ingresoOriginal: Math.round(iOrig),
      ingresoEscenario: Math.round(iEsc),
      gastoOriginal: Math.round(gOrig),
      gastoEscenario: Math.round(gEsc),
      saldoAcumOriginal: Math.round(acumOrig),
      saldoAcumEscenario: Math.round(acumEsc),
    });
  }

  const brechaOriginal = Math.round(gastosTotalesOriginal - ingresosTotalesOriginal);
  const brechaNueva = Math.round(gastosTotalesEscenario - ingresosTotalesEscenario);
  const diferenciaBrecha = brechaNueva - brechaOriginal;

  const semaforoOriginal = getConsoleSemaphore(brechaOriginal, mesCriticoOriginal);
  const semaforoNuevo = getConsoleSemaphore(brechaNueva, mesCriticoNuevo);

  // 4. Lista priorizada de qué queda sin financiamiento o se reduce (no núcleo primero; OE1 al último)
  const buckets: {
    id: string;
    rubro: string;
    categoria: 'No núcleo' | 'Núcleo de campo (protegido al final)';
    actividades: string;
    presupuesto: number;
  }[] = [
    {
      id: 'bucket_admin',
      rubro: '1. Operación administrativa e indirectos',
      categoria: 'No núcleo',
      actividades: 'ADM-01, ADM-02, ADM-03 (estructura general)',
      presupuesto:
        atomicTotalScenario.adm_01 + atomicTotalScenario.adm_02 + atomicTotalScenario.adm_03,
    },
    {
      id: 'bucket_oe3',
      rubro: '2. OE3 · Certificación, escuelas y MIP en mango',
      categoria: 'No núcleo',
      actividades: 'ACT-08, ACT-14 (formación técnica y parcelas)',
      presupuesto: atomicTotalScenario.act_08 + atomicTotalScenario.act_14,
    },
    {
      id: 'bucket_proc_com',
      rubro: '3. Procuración, comunicación y estudio de réplica',
      categoria: 'No núcleo',
      actividades: 'ACT-09–11, ACT-15, ACT-18 y costo de campaña',
      presupuesto:
        atomicTotalScenario.act_09_11 +
        atomicTotalScenario.act_15 +
        atomicTotalScenario.act_18 +
        extraNoNucleoCosto,
    },
    {
      id: 'bucket_meal',
      rubro: '4. MEAL · Evaluación externa y documentación final',
      categoria: 'Núcleo de campo (protegido al final)',
      actividades: 'ACT-17 (evaluación externa Año 3)',
      presupuesto: atomicTotalScenario.act_17,
    },
    {
      id: 'bucket_oe2',
      rubro: '5. OE2 · Monitoreo, protocolo y registro de incidentes',
      categoria: 'Núcleo de campo (protegido al final)',
      actividades: 'ACT-02, ACT-05, ACT-12, ACT-16',
      presupuesto:
        atomicTotalScenario.act_02 +
        atomicTotalScenario.act_05 +
        atomicTotalScenario.act_12 +
        atomicTotalScenario.act_16 +
        extraShockNucleo,
    },
    {
      id: 'bucket_oe1',
      rubro: '6. OE1 · Mediación territorial y mesas multiactor (último en tocarse)',
      categoria: 'Núcleo de campo (protegido al final)',
      actividades: 'ACT-04, ACT-06, ACT-13',
      presupuesto:
        atomicTotalScenario.act_04 + atomicTotalScenario.act_06 + atomicTotalScenario.act_13,
    },
  ];

  let deficitRestante = Math.max(0, brechaNueva);
  const impactosOrdenados: PriorityCutItem[] = buckets.map((b, idx) => {
    const pres = Math.round(b.presupuesto);
    const recorte = Math.min(pres, deficitRestante);
    deficitRestante = Math.max(0, deficitRestante - recorte);
    const financiado = Math.max(0, pres - recorte);
    const estado: PriorityCutItem['estado'] =
      recorte === 0 ? 'Protegido' : financiado === 0 ? 'Sin financiamiento' : 'Reducción parcial';

    return {
      id: b.id,
      orden: idx + 1,
      rubro: b.rubro,
      categoria: b.categoria,
      actividades: b.actividades,
      presupuestoEscenario: pres,
      montoRecortado: Math.round(recorte),
      montoFinanciado: Math.round(financiado),
      estado,
    };
  });

  const rubroInfo = CONSOLE_EXPENSE_TARGETS.find((t) => t.id === levers.recorteRubroLinea);
  const nucleoInfo = CONSOLE_EXPENSE_TARGETS.find((t) => t.id === levers.pausaNucleoActividad);

  const notasActivas: string[] = [];
  if (brechaNueva > 0) {
    notasActivas.push(
      `Brecha proyectada de $${brechaNueva.toLocaleString('es-MX')} MXN. Recuerda que incluso el "confirmado en plan" tiene $0 recibidos en caja al corte.`
    );
  }
  if (procMonto > 0) {
    notasActivas.push(
      `Palanca de procuración activa por $${procMonto.toLocaleString('es-MX')} MXN (HIPÓTESIS NO CONFIRMADA): el desembolso entra en el mes ${procMesIngreso} tras ${procMesesGestion} mes(es) de gestión, con un costo operativo de campaña de $${procCostoTotal.toLocaleString('es-MX')}.`
    );
  }
  if (shocks.some((s) => s.operacion === 'aumentar_demanda' && s.monto > 0)) {
    notasActivas.push(
      'Supuesto aplicado en aumento de demanda: el % ingresado incrementa el gasto de campo proporcional al núcleo del año correspondiente durante los meses activos.'
    );
  }

  return {
    isModified,
    brechaOriginal,
    brechaNueva,
    diferenciaBrecha,
    mesCriticoOriginal,
    mesCriticoNuevo,
    saldoMinimoOriginal: Math.round(saldoMinimoOriginal),
    mesSaldoMinimoOriginal,
    saldoMinimoEscenario: Math.round(saldoMinimoEscenario),
    mesSaldoMinimoEscenario,
    ingresosTotalesOriginal: Math.round(ingresosTotalesOriginal),
    ingresosTotalesEscenario: Math.round(ingresosTotalesEscenario),
    gastosTotalesOriginal: Math.round(gastosTotalesOriginal),
    gastosTotalesEscenario: Math.round(gastosTotalesEscenario),
    semaforoOriginal,
    semaforoNuevo,
    reglaSemaforoTexto:
      'Verde: sin brecha (≤ $0) y sin mes crítico. Amarillo: brecha > $0 o mes crítico posterior al mes 6. Rojo: mes crítico en mes 6 o antes, o brecha superior al 25 % del plan (> $884,986).',
    flujoMensual,
    impactosOrdenados,
    palancasResumen: {
      rubroLiberadoMxn: Math.round(rubroLiberadoMxn),
      rubroImpactoTexto:
        levers.recorteRubroPct > 0
          ? `${rubroInfo?.descripcionImpacto ?? ''} (${levers.recorteRubroPct}% desde mes ${levers.recorteRubroMesInicio})`
          : 'Sin recorte de rubro activo.',
      nucleoLiberadoMxn: Math.round(nucleoLiberadoMxn),
      nucleoImpactoTexto:
        levers.pausaNucleoPct > 0
          ? `${nucleoInfo?.descripcionImpacto ?? ''} (${levers.pausaNucleoPct}% desde mes ${levers.pausaNucleoMesInicio})`
          : 'Sin pausa o reducción del núcleo activa.',
      procuracionIngresoMxn: Math.round(procMonto),
      procuracionCostoMxn: procCostoTotal,
      procuracionMesIngreso: procMesIngreso,
    },
    notasActivas,
  };
}

