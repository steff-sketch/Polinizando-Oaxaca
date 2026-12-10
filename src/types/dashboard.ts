export type EvidenceGrade = 'A' | 'B' | 'A/B' | 'B/C' | 'C' | 'D' | 'E' | 'F' | 'B/E';

export type SemaphoreStatus = 'resiste' | 'se_adapta' | 'se_rompe';

export type ModuleId =
  | 'm0'
  | 'm1'
  | 'm2'
  | 'm3'
  | 'resiliencia';

export interface SourceCitation {
  id: number;
  citaOxford: string;
  documento: 'diagnostico' | 'planeacion' | 'procuracion';
  secciones: string[];
}

export interface AnnualBudgetRow {
  anio: string;
  clave: string;
  requerido: number;
  confirmadoPlan: number;
  porcentajeConfirmado: number;
  brecha: number;
  recibido: number;
  nota: string;
  semaforo: 'verde' | 'ambar' | 'rojo';
}

export interface OverviewData {
  fuenteMeta: string;
  corteInformacion: string;
  organizacion: {
    nombre: string;
    constitucion: string;
    inicioOperaciones: string;
    territorio: string[];
    ventanaCritica: string;
    historialEjecutado: { anio: number; montoMxn: number }[];
  };
  cifrasAncla: {
    planTotalMxn: number;
    confirmadoPlanMxn: number;
    porcentajeConfirmado: number;
    brechaTotalMxn: number;
    recibidoRealMxn: number;
    proyectoMipOtorgadoMxn: number;
    proyectoMipSolicitadoMxn: number;
    proyectoMipDuracionMeses: number;
    subvencion50Mxn: number;
    ruffordMxn: number;
    globalEbaMxn: number;
    dobleConteoPotencialMxn: number;
    whitleyAnio1Mxn: number;
    municipiosCount: number;
    apicultoresMin: number;
    apicultoresMax: number;
    colmenasMin: number;
    colmenasMax: number;
    avisoPrevioHoras: number;
  };
  seisCifrasHistoria: {
    valor: string;
    etiqueta: string;
    detalle: string;
    fuenteIds: number[];
    grado: EvidenceGrade;
  }[];
  resumenAnual: AnnualBudgetRow[];
  responsablesReales: {
    nombre: string;
    rol: string;
    estado: 'Asignado' | 'Por contratar' | 'Por definir';
  }[];
  alertasCriticas: {
    id: string;
    titulo: string;
    detalle: string;
    severidad: 'alta' | 'media';
  }[];
  cadenaResumen: {
    paso: string;
    etiqueta: string;
    descripcion: string;
  }[];
}

export interface ProblemTreeData {
  causas: string[];
  problemaCentral: string;
  efectos: string[];
}

export interface StressScenarioDef {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string;
  categoriaPDF: 'resiste_o_adapta' | 'mas_disruptivo';
  impactoComponentes: Record<'C1' | 'C2' | 'C3' | 'C4' | 'C5', SemaphoreStatus>;
  explicacion: string;
}

export interface M1DiagnosticoData {
  fuenteMeta: string;
  problemaPagina: {
    cicloCuatroPasos: { paso: number; titulo: string; detalle: string; fuenteIds: number[] }[];
    testimonio50: {
      texto: string;
      anio: number;
      categoria: EvidenceGrade;
      fuenteId: number;
      advertencia: string;
    };
    sinAviso: string;
    conflictoCalendarios: string;
    arbolProblema: ProblemTreeData;
    lineaTiempo: {
      hito: string;
      titulo: string;
      detalle: string;
      fuenteIds: number[];
      grado: EvidenceGrade;
    }[];
  };
  poblacion: {
    apicultoresMin: number;
    apicultoresMax: number;
    colmenasPorApicultorRef2017: number;
    colmenasEstMin: number;
    colmenasEstMax: number;
    gradoUniverso: EvidenceGrade;
    fuenteUniversoId: number;
    estratosOficiales: { estrato: string; criterio: string }[];
    vacioDesglose: string;
    puebloHuaveNota: { texto: string; hablantes: number; totalHabitantes: number; anio: number; fuenteId: number };
    propuestaValidar: {
      productoresDirectos: number;
      participacionFemeninaMinPct: number;
      familiaresIndirectosAprox: number;
      escuelasCampoProductores: number;
      monitoresEquipados: number;
      fechaPropuesta: string;
      nota: string;
    };
    directos: string[];
    indirectos: string[];
  };
  geografia: {
    municipios: {
      nombre: string;
      participacionPct: number | null;
      toneladas: number | null;
      caracteristica: string;
      ordenCorredor: number;
      fuenteIds: number[];
    }[];
    coincidenciaTotal: {
      espacial: string;
      temporal: string;
      gestion: string;
    };
    cifraEnDisputa: {
      siap2022Ha: number;
      fuentesPeriodisticasMinHa: number;
      fuentesPeriodisticasMaxHa: number;
      nota: string;
    };
    notaMapaSinCoordenadas: string;
  };
  tdaAsimetrico: {
    intro: string;
    eslabones: {
      id: string;
      eslabon: string;
      detalle: string;
      grado: EvidenceGrade;
      fuenteIds: number[];
    }[];
    solido: string;
    hipotetico: string;
    escalaEvidencia: { grados: string; descripcion: string; color: string }[];
  };
  actores: {
    lista: {
      actor: string;
      tipo: string;
      queHace: string;
      aQuienAtiende: string;
      dondeTrabaja: string;
      capacidad: 'Alta' | 'Alta técnica' | 'Media-alta' | 'Media' | 'Alta en sus regiones' | 'Facilitación';
      relacion: string;
      cubreMonitoreo: boolean;
      cubreMediacion: boolean;
      fuenteIds: number[];
    }[];
    lecturaMapa: string;
    filaFaltante: {
      actor: string;
      queHace: string;
      aQuienAtiende: string;
      como: string;
    };
  };
  metodoVacios: {
    metodos: { tema: string; marco: string; fuenteIds: number[] }[];
    duplicaciones: string;
    vacios: {
      categoria: 'Vacío real' | 'Vacío de información' | 'No es vacío';
      items: string[];
      nota: string;
      fuenteIds: number[];
    }[];
  };
  barrerasDiferenciador: {
    barreras: { numero: number; titulo: string; descripcion: string }[];
    oportunidad: string;
    diferenciador: { funcion: string; quienCubre: string; polinizando: string }[];
  };
  teoriaCambio: {
    fases: { fase: string; horizonte: string; hitos: string[] }[];
    componentes: {
      id: 'C1' | 'C2' | 'C3' | 'C4' | 'C5';
      titulo: string;
      esNucleo?: boolean;
      esCondicional?: boolean;
      descripcion: string;
    }[];
    outputs: { valor: string; descripcion: string; notaMetasPendientes: string }[];
    outcomes: { cambio: string; confianza: EvidenceGrade; etiquetaConfianza: string }[];
    esferas: { controlDirecto: string; influencia: string; fueraDeControl: string };
    impacto5a10Anios: string;
  };
  supuestosRiesgos: {
    supuestos: { id: string; supuesto: string; siFalla: string; componentesAfectados: ('C1' | 'C2' | 'C3' | 'C4' | 'C5')[] }[];
    pestel: { factor: string; detalle: string; componente: string; fuenteIds: number[] }[];
    riesgos: { riesgo: string; probImpacto: string; planB: string }[];
  };
  indicadoresEstres: {
    kpis: { clave: string; indicador: string; ritmo: string; meta: string }[];
    objetivosEstrategicos: { clave: string; titulo: string }[];
    reglaLineaBase: string;
    escenariosEstres: StressScenarioDef[];
    lecturaHonesta: string;
  };
  fuentesOxford: SourceCitation[];
}

export interface M2PlaneacionData {
  fuenteMeta: string;
  arbolSoluciones: {
    impactoLargoPlazo: string;
    objetivoCentral: string;
    transformaciones: { numero: number; titulo: string; detalle: string }[];
    productosVerificables: string[];
    condicionCalidad: string;
    pasosPriorizacion: { paso: number; titulo: string }[];
    matrizPriorizacion: {
      accion: string;
      prioridad: string;
      controlOng: string;
      condicionAvanzar: string;
      impactoScore: number;
      esfuerzoScore: number;
    }[];
    controlOngVsAliados: { controla: string; dependeAliados: string };
  };
  identidad: {
    misionPropuesta: string;
    vision3AniosPropuesta: string;
    valores: { valor: string; regla: string }[];
    propuestaValor: string;
    estado: string;
  };
  estrategiaExterna: {
    objetivos: { numero: number; titulo: string; detalle: string }[];
    controlableVsExterno: { controlable: string; externo: string };
    fases: { fase: string; detalle: string }[];
    puertaDecisionCriterios: string[];
    serviciosSi: string;
    serviciosNo: string;
  };
  estrategiaInterna: {
    equipoMinimoFunciones: string[];
    brechasEvaluar: string[];
    nueveProcesosPrioritarios: string[];
    sistemasMinimos: string[];
    cicloMeal: string;
  };
  matrizEstrategica: {
    horizonteAnios: { anio: string; foco: string; detalle: string }[];
    objetivos: {
      clave: string;
      objetivo: string;
      indicadorPrincipal: string;
      meta: string;
      responsable: string;
    }[];
    primeros90a120Dias: string;
  };
  iniciativas: {
    lista: {
      codigo: string;
      titulo: string;
      descripcion: string;
      responsable: string;
      coste: string;
      puerta: string;
    }[];
    fichaObligatoriaCampos: string[];
    cicloVida: { etapa: string; regla: string }[];
  };
  poa: {
    anio1: {
      objetivo: string;
      total: number;
      operacion: number;
      campoDirectoAprox: number;
      confirmadoPlan: number;
      porcentaje: number;
      brecha: number;
      notaCostosPiloto: string;
      actividades: {
        clave: string;
        actividad: string;
        periodo: string;
        responsable: string;
        presupuesto: number | null;
        presupuestoTexto: string;
        financiador: string;
        estado: string;
        semaforo: 'verde' | 'ambar' | 'rojo';
      }[];
    };
    anio2: {
      notaCondicional: string;
      total: number;
      confirmadoPlan: number;
      porcentaje: number;
      brecha: number;
      revisionSemestral: string;
      actividades: {
        clave: string;
        actividad: string;
        periodo: string;
        indicador: string;
        presupuesto: number;
        financiador: string;
        estado: string;
        semaforo: 'verde' | 'ambar' | 'rojo';
      }[];
    };
    anio3: {
      notaEvaluacion: string;
      total: number;
      confirmadoPlan: number;
      brecha: number;
      productosAnio: string;
      actividades: {
        clave: string;
        actividad: string;
        periodo: string;
        responsable: string;
        presupuesto: number;
        financiador: string;
        estado: string;
        semaforo: 'verde' | 'ambar' | 'rojo';
      }[];
    };
    seguimiento: {
      frecuencias: { ritmo: string; foco: string }[];
      semaforosRegla: { color: string; significado: string }[];
      notaKpiRojo: string;
    };
  };
  gobernanza: {
    planos: { area: string; rol: string; responsable: string; estado: string }[];
    notaEstatutos: string;
    raci: { decision: string; aprueba: string; ejecuta: string; consultaInforma: string }[];
    reglaPagos: string;
    tomaDecisionesPorTipo: { tipo: string; instancia: string }[];
    conflictosInteres: string;
    rendicionCuentas: string;
    quejasRetroalimentacion: string;
    riesgosGobernanza: { riesgo: string; senalTemprana: string; controlRespuesta: string; responsable: string }[];
    sucesion: string;
    continuidadOperativa: string;
    controlesFinancieros: { control: string; regla: string; evidencia: string }[];
  };
}

export interface M3ProcuracionData {
  fuenteMeta: string;
  calendario: {
    momentosTerritorio: { momento: string; territorio: string; procuracion: string }[];
    cadenciaGestion: { ritmo: string; foco: string }[];
    campanaFloracion: {
      periodo: string;
      piezas: { pieza: string; fecha: string; titulo: string }[];
      revisiones: string[];
      reglas: string[];
      cuatroDecisionesBloquean: { numero: number; decision: string; porQueBloquea: string }[];
    };
    ventanasConvocatorias: {
      id: string;
      financiadorHito: string;
      fechaLimite: string;
      diasRestantesRef: number | null;
      urgencia: 'inmediata' | 'proxima' | 'ciclo_2028' | 'por_ciclo';
      estadoAl3Dic2026: string;
      escenarios?: string;
    }[];
    reglaCalendario: string;
  };
  proyectoMip: {
    titulo: string;
    formato: string;
    fechaFirma: string;
    marcoCumplimiento: string;
    duracionMeses: number;
    solicitadoMxn: number;
    otorgadoMxn: number;
    promedioMensualMxn: number;
    aproxUsd: number;
    tipoCambioRef: number;
    fuentesPaquete: { fuente: string; montoMxn: number; nota: string }[];
    objetivos: { clave: string; titulo: string; detalle: string }[];
    desglosePresupuesto: { categoria: string; montoMxn: number; porcentaje: number }[];
    lecturaHonestaFuentes: string;
    ajusteAlcance: { meta: string; original: string; ajustada: string }[];
    ajusteLoePersonal: { puesto: string; originalPct: number; ajustadoPct: number }[];
    banderasDetectadas: string[];
    queSigue: string;
  };
  buyerPersonas: {
    pasosMetodologicos: string[];
    notaHipotesis: string;
    arquetipos: {
      id: 'A' | 'B' | 'C';
      nombre: string;
      subtitulo: string;
      donaPor: string;
      pruebaExige: string;
      canal: string;
      montoTipoTexto: string;
      montoHipotesisBaseMxn: number;
      periodicidad: 'unica' | 'mensual';
      objecionTipica: string;
      frase: string;
      queBusca: string[];
      comoSeLeHabla: string[];
      lugarEnElPlan: string;
    }[];
  };
  rutaDonante: {
    notaLimite: string;
    etapas: {
      numero: number;
      etapa: string;
      quePiensa: string;
      metricaGestion: string;
      registroSistema: string;
      senalAvance: string;
      riesgoAbandono: string;
      tasaConversionHipotesisDefault: number;
    }[];
    momentosNoNegociables: { momento: string; plazo: string; queOcurre: string }[];
    escaleraPeldaños: string[];
    efectoCompuesto: string;
  };
  sistemaProcuracion: {
    totalPestanias: number;
    notaConfidencialidad: string;
    bloquesPestanias: { bloque: string; descripcion: string }[];
    resumenOperativo: {
      financiadoresCrm: number;
      oportunidadesPipeline: number;
      asignacionesRegistradas: number;
    };
    decisionesPendientes: { pieza: string; queDecide: string }[];
    tresViasRecaudacion: {
      via: string;
      titulo: string;
      detalle: string;
      valorReferenciaHipotesis: string;
    }[];
    pestaniasCatalogo: {
      id: string;
      nombre: string;
      bloque: string;
      proposito: string;
      registrosClave: string;
    }[];
    crmFinanciadores: {
      id: string;
      nombre: string;
      tipo: string;
      pais: string;
      estadoPipeline: string;
      ventana: string;
      montoReferencia: string;
      requisitoClave: string;
      contactoPublicado: string;
    }[];
    pipelineOportunidades: {
      id: string;
      oportunidad: string;
      via: string;
      responsable: string;
      etapa: string;
      montoEstimadoMxn: number | null;
      probabilidadHipotesisPct: number | null;
      siguientePaso: string;
      fechaLimite: string;
    }[];
    asignacionesResumen: {
      fuente: string;
      anio: string;
      montoPlanMxn: number;
      estadoEnHoja: string;
      observacion: string;
    }[];
  };
}

export interface ModuleResilienceSummary {
  moduleId: ModuleId;
  modulo: string;
  escenario: string;
  resultado: string;
  semaforo: SemaphoreStatus;
  esSimulado: boolean;
}
