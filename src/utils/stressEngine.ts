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
