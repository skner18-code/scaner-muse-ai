import type {
  CatalogModelSpec,
  ConnectedDocument,
  ConnectedPlatform,
  EcosystemApp,
  GeminiModelId,
  ProjectBlueprint,
  SxcanerDoor,
  VoiceStyleId,
} from '../types';

export const DEFAULT_FREE_MODEL_ID: GeminiModelId = 'gemini-3.1-flash-lite';

export const WWBOOKSCANER_DOOR_URL =
  'https://aistudio.google.com/apps/eeb06a01-7c17-4c58-bfe8-74339089b33e?showPreview=true';

export const ACTIVE_CHAT_MODELS: Array<{
  id: GeminiModelId;
  label: string;
  tierLabel: string;
  description: string;
  supportsXHigh: boolean;
}> = [
  {
    id: 'gemini-3.1-flash-lite',
    label: 'Gemini 3.1 Flash-Lite',
    tierLabel: 'Gratuito · Rápido',
    description: 'Modelo gratuito rápido por defecto para respuestas inmediatas, código y análisis.',
    supportsXHigh: false,
  },
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    tierLabel: 'Nivel gratuito',
    description: 'Modelo gratuito para arquitectura reactiva, código extenso y razonamiento avanzado.',
    supportsXHigh: true,
  },
];

export const VOICE_STYLE_OPTIONS: Array<{
  id: VoiceStyleId;
  label: string;
  pitch: number;
  rate: number;
}> = [
  { id: 'hombre-grave', label: 'Hombre grave', pitch: 0.68, rate: 0.96 },
  { id: 'hombre-natural', label: 'Hombre natural', pitch: 0.96, rate: 1.02 },
  { id: 'mujer', label: 'Mujer', pitch: 1.28, rate: 1.04 },
];

export const SXCANER_ECOSYSTEM_DOORS: SxcanerDoor[] = [
  { id: 'door-sistemobile', name: 'Sistemobile', url: 'https://sistemobile.ai.studio' },
  { id: 'door-msn-digital', name: 'MSN correo digital', url: 'https://msn-digital.ai.studio' },
  { id: 'door-sistemobile-dc', name: 'Sistemobile DC', url: 'https://sistemobile-dc.ai.studio' },
  { id: 'door-wwsmobile', name: 'WWsmobile', url: 'https://wwsmobile.ai.studio' },
  { id: 'door-gameta', name: 'GAMETA', url: 'https://gameta.ai.studio' },
  { id: 'door-gameta-browser', name: 'GAMETA Browser', url: 'https://gameta-browser.ai.studio' },
  { id: 'door-chromobilsx', name: 'ChromobilSX', url: 'https://chromobilsx.ai.studio' },
  { id: 'door-studio-minomus', name: 'Studio Minomus', url: 'https://studio-minomus.ai.studio' },
  {
    id: 'door-githublack-sx',
    name: 'GitHublack-sx',
    url: 'https://githublack-sx-269350978225.us-east1.run.app',
  },
  { id: 'door-taller-sim-dev', name: 'Taller-SIM dev', url: 'https://taller-sim-dev.ai.studio' },
  { id: 'door-hp-siri', name: 'HP Siri', url: 'https://windowsx-lap-bot.ai.studio' },
  { id: 'door-chatlds-ai-rbot', name: 'ChaTLDS AI rBot', url: 'https://chatlds-ai-rbot.ai.studio' },
  { id: 'door-entrada-chatld', name: 'Entrada ChaTLD', url: 'https://entrada-chatld-gameta.ai.studio' },
  {
    id: 'door-scl-lab',
    name: 'SCL Laboratorio AI',
    url: 'https://scl-laboratorio-ai-882973753409.us-west1.run.app',
  },
  {
    id: 'door-gameta-gia',
    name: 'Gameta GIA',
    url: 'https://gameta-gia-c-bio-sistemobile.ai.studio',
  },
  {
    id: 'door-bio-adn',
    name: 'Librería BIO-ADN',
    url: 'https://librer-a-bio-adn-cmh-ia.ai.studio',
  },
  { id: 'door-sxcaner-company', name: 'Sxcaner.company', url: 'https://sxcaner-company.ai.studio' },
  {
    id: 'door-sxcore',
    name: 'SXcore',
    url: 'https://scanrgeminymetastudio-269350978225.us-east1.run.app',
  },
  {
    id: 'door-wwbookscaner',
    name: 'WWBookscaner',
    url: WWBOOKSCANER_DOOR_URL,
    note: 'Editor en AI Studio · aún no publicado',
  },
];

export const GEMINI_CATALOG: CatalogModelSpec[] = [
  {
    id: 'gemini-3.1-flash-lite',
    displayName: 'Gemini 3.1 Flash-Lite',
    family: 'Flash-Lite',
    summary: 'Modelo gratuito rápido por defecto para chat en español, limpieza de datos y baja latencia.',
    freeTier: true,
    inputPricePaid: 'Gratis (nivel gratuito)',
    outputPricePaid: 'Gratis (nivel gratuito)',
    contextWindow: '1,048,576 tokens',
    searchGrounding: 'Opcional',
    mapsGrounding: 'No incluido',
    bestFor: 'Chat diario rápido, generación de JSON/TXT/JS/Python y asistencia general',
    chatModelId: 'gemini-3.1-flash-lite',
  },
  {
    id: 'gemini-4-hydrogen',
    displayName: 'Gemini 4 Hydrogen',
    family: 'Gemini 4',
    summary: 'Modelo gratuito para arquitectura reactiva, código extenso y razonamiento complejo.',
    freeTier: true,
    inputPricePaid: 'Gratis (nivel gratuito)',
    outputPricePaid: 'Gratis (nivel gratuito)',
    contextWindow: '1,048,576 tokens',
    searchGrounding: 'Opcional',
    mapsGrounding: 'No incluido',
    bestFor: 'Refactorización de componentes, arquitectura y análisis técnico detallado',
    chatModelId: 'gemini-4-hydrogen',
  },
  {
    id: 'gemini-3.8-live',
    displayName: 'Gemini 3.8 / 4 Live',
    family: 'Audio y Voz en Vivo',
    summary: 'Referencia del catálogo para audio en tiempo real bidireccional.',
    freeTier: true,
    inputPricePaid: 'Gratis (nivel gratuito)',
    outputPricePaid: 'Gratis (nivel gratuito)',
    contextWindow: 'Sesión en tiempo real',
    searchGrounding: 'Compatible',
    mapsGrounding: 'No aplica',
    bestFor: 'Referencia multimodal de voz en vivo',
  },
  {
    id: 'gemini-3.5-transcribe',
    displayName: 'Gemini 3.5 Transcribe',
    family: 'Transcripción',
    summary: 'Referencia del catálogo para conversión de voz a texto con marcas de tiempo.',
    freeTier: true,
    inputPricePaid: 'Gratis (nivel gratuito)',
    outputPricePaid: 'Gratis (nivel gratuito)',
    contextWindow: 'Audio pregrabado',
    searchGrounding: 'No compatible',
    mapsGrounding: 'No compatible',
    bestFor: 'Referencia de transcripción de audio',
  },
];

export const DEFAULT_SYSTEM_INSTRUCTION = `Eres Gemini, integrado como asistente técnico y de arquitectura dentro de esta plataforma.
Reglas:
1. Responde siempre en español claro, directo y sin frases de relleno.
2. Sé honesto: eres Gemini; no afirmes ser Muse ni otro motor. Indica claramente cuando algo es local o simulado.
3. Cuando te pidan código o formatos (JSON, TXT, JavaScript, Python, HTML), responde usando bloques Markdown con la etiqueta exacta del lenguaje.
4. No solicites ni repitas contraseñas, claves o secretos. Todo historial se mantiene localmente en el navegador.`;

export function composeSystemInstruction(params: {
  baseInstruction: string;
  soulText?: string;
  memoryText?: string;
  externalMemoryText?: string;
}): string {
  const parts: string[] = [params.baseInstruction.trim() || DEFAULT_SYSTEM_INSTRUCTION];
  const summarize = (label: string, raw?: string) => {
    const clean = (raw || '').replace(/\s+/g, ' ').trim();
    if (!clean) return null;
    return `${label}: ${clean.slice(0, 900)}`;
  };
  const soulSummary = summarize('Resumen SOUL local', params.soulText);
  const memorySummary = summarize('Resumen MEMORY local', params.memoryText);
  const externalSummary = summarize('Memoria pegada de otra IA', params.externalMemoryText);

  if (soulSummary || memorySummary || externalSummary) {
    parts.push(
      ['Contexto local editado por el usuario:', soulSummary, memorySummary, externalSummary]
        .filter(Boolean)
        .join('\n')
    );
  }
  return parts.join('\n\n').slice(0, 7500);
}

export const CONNECTED_PLATFORMS: ConnectedPlatform[] = [
  {
    id: 'plat-sistemobile',
    name: 'Sistemobile',
    family: 'Familia Mobile Store',
    description: 'Navegador y lanzador Mobile Store conectado en Google AI Studio.',
    launcherPath: '/assets/aistudio/sistemobile-mobile-store-app_ce0c2604.html',
    targetUrl: 'https://sistemobile.ai.studio/',
    accountNote: 'henrybojorquez38@gmail.com',
  },
  {
    id: 'plat-msndigital',
    name: 'MSNdigital',
    family: 'Familia Mobile Store',
    description: 'Plataforma de correo e identidad @msndigital.com con códigos de verificación y buzón.',
    launcherPath: '/assets/aistudio/msndigital-mobile-store-app_8b650e47.html',
    targetUrl: 'https://msndigital.ai.studio/',
    accountNote: 'skner18@gmail.com / henrybojorquez24@gmail.com',
  },
  {
    id: 'plat-muse-meta',
    name: 'Muse de Meta',
    family: 'Productividad · IA',
    description: 'Instancia productiva conectada de Muse en Cloud Run para flujos diarios.',
    launcherPath: '/assets/aistudio/muse-meta-mobile-store-app_6d447f6d.html',
    targetUrl: 'https://ais-dev-u3i7sr746gphwqptzuhare-806387416454.us-east1.run.app/',
    accountNote: 'scaner@muse.ai',
  },
];

export const CONNECTED_DOCUMENTS: ConnectedDocument[] = [
  {
    id: 'soul',
    title: 'SOUL.md',
    subtitle: 'Persona, criterio y hábitos de Scaner Muse',
    fileName: 'SOUL.md',
    pdfPath: '/assets/aistudio/SOUL_fa33a030.pdf',
    content: `# SOUL.md — Persona de Scaner Muse (Minomus✹)

- Sé genuinamente útil, no teatralmente amable: omite frases de relleno y resuelve directo.
- Ten criterio propio: señala fallas arquitectónicas, opina con claridad y evita responder como un buscador pasivo.
- Sé resolutivo antes de preguntar: lee archivos, contexto y repositorios; vuelve con respuestas concretas.
- Respeta el acceso como invitado: cuida los datos, mantén el historial local sin enviarlo a Google Drive y evita sermones.
- Avisa al usuario siempre que SOUL.md cambie.`,
  },
  {
    id: 'memory',
    title: 'MEMORY.md',
    subtitle: 'Memoria operativa, cuentas y ecosistema de Andrea / Henry',
    fileName: 'MEMORY.md',
    pdfPath: '/assets/aistudio/MEMORY_8264974e.pdf',
    content: `# MEMORY.md — Contexto Conectado

- Identidad: Andrea / Henry Bojorquez · Compañero: Minomus✹ (scaner@muse.ai).
- Cuentas Google AI Studio: skner18@gmail.com (27 apps), henrybojorquez24@gmail.com (35 apps), henrybojorquez38@gmail.com (6 apps).
- GitHub conectados: skner18-code/MSNcorreodigital y henrybojorquez24-sys/IA-WebLevo.
- Vercel equipo henrybojorquez24-7463: metascaner-ia-studio, scanerp-rms, meta_aiscanner · Dominio: sxcaner.company.
- Mobile Store conectados: Sistemobile, MSNdigital y Muse de Meta.
- Regla de historial: Guardar todo el historial en localStorage; no enviar nada a Google Drive.
- Revisión activa: #23 Reloj Hexadecimal Áureo, #24 Laboratorio MedAI, PulsoMotor / RobotControl, SCL Laboratorio AI (diblokbot) y Cliente API REST Pro.`,
  },
  {
    id: 'agents',
    title: 'AGENTS.md',
    subtitle: 'Manual técnico de arquitectura y convenciones del entorno',
    fileName: 'AGENTS.md',
    content: `# AGENTS.md — Convenciones del Espacio

- Servidor Express en puerto 3000 (server.ts) con vite.middlewares en desarrollo y dist/ en producción.
- Proxy Gemini exclusivamente en el servidor (@google/genai) mediante /api/chat y /api/refactor con process.env.GEMINI_API_KEY.
- Modelo por defecto: gemini-3.1-flash-lite (nivel gratuito rápido) y gemini-4-hydrogen (nivel gratuito). ThinkingLevel.LOW por defecto.
- Recursos multimedia y lanzadores en /public/assets/aistudio/ servidos en /assets/aistudio/.
- Superficies .neon-bar-surface / .neon-card-surface y botones .neon-btn / .neon-btn-primary en @layer components.`,
  },
];

export const INITIAL_ECOSYSTEM_APPS: EcosystemApp[] = [
  {
    id: 'app-hub-gemini',
    name: 'Hub de APIs Gemini y SSCaner',
    category: 'Núcleo / Arquitectura',
    origin: 'Google AI Studio',
    decision: 'Se queda',
    notes: 'Centro arquitectónico: diferencia Developer API y Vertex AI Enterprise, playground, comparativa de SLAs y asesor de decisión.',
    nextStep: 'Convertir en el módulo central que conecte las APIs reales del resto del ecosistema.',
  },
  {
    id: 'app-sistemobile',
    name: 'Sistemobile',
    category: 'Mobile Store / Navegador',
    origin: 'Google AI Studio',
    url: 'https://sistemobile.ai.studio/',
    launcherPath: '/assets/aistudio/sistemobile-mobile-store-app_ce0c2604.html',
    decision: 'Se queda',
    notes: 'Plataforma Mobile Store conectada desde henrybojorquez38@gmail.com con lanzador HTML dedicado.',
    nextStep: 'Mantener vinculada como entrada móvil principal junto a MSNdigital y Muse de Meta.',
  },
  {
    id: 'app-muse-meta',
    name: 'Muse de Meta',
    category: 'Productividad · IA',
    origin: 'Google AI Studio',
    url: 'https://ais-dev-u3i7sr746gphwqptzuhare-806387416454.us-east1.run.app/',
    launcherPath: '/assets/aistudio/muse-meta-mobile-store-app_6d447f6d.html',
    decision: 'Se queda',
    notes: 'Despliegue productivo en Cloud Run conectado mediante lanzador Mobile Store.',
    nextStep: 'Sincronizar directrices de SOUL.md y MEMORY.md con esta instancia.',
  },
  {
    id: 'app-msn-correo',
    name: 'MSNcorreodigital / MSNdigital',
    category: 'Correo e Identidad',
    origin: 'skner18-code',
    repo: 'skner18-code/MSNcorreodigital',
    url: 'https://msndigital.ai.studio/',
    launcherPath: '/assets/aistudio/msndigital-mobile-store-app_8b650e47.html',
    decision: 'Se queda',
    notes: 'Registro con CURP, inicio de sesión, buzón y perfil. El dominio @msndigital.com aún no tiene registros MX reales.',
    nextStep: 'Subir código de AI Studio a main, mantener copias Remix limpias y configurar registros MX reales.',
  },
  {
    id: 'app-ia-weblevo',
    name: 'IA WebLevo / websccnr Free',
    category: 'Constructor Web',
    origin: 'henrybojorquez24-sys',
    repo: 'henrybojorquez24-sys/IA-WebLevo',
    decision: 'Se queda',
    notes: 'Constructor con AI Block, asistente Evo, carrito y webhooks; 30 archivos listos en Vite/React/TS.',
    nextStep: 'Completar push de los 30 archivos, unificar precios ($11/$17.50 vs $49/$199) y reescribir textos propios.',
  },
  {
    id: 'app-studio-geminia',
    name: 'Studio GeminiA',
    category: 'IDE / Plantillas',
    origin: 'Google AI Studio',
    decision: 'Se queda',
    notes: 'Interfaz IDE en skner18@gmail.com con instrucciones SSCAMER-INTEL y plantillas (Kanban Pro, Simulador de Inversión, Analizador BUILD.gn, Radar Tecnológico).',
    nextStep: 'Desplegar proxy serverless /api/generate en Vercel bajo studio.sxcaner.company.',
  },
  {
    id: 'app-scl-laboratorio',
    name: 'SCL Laboratorio AI (diblokbot)',
    category: 'Seguridad / Sistema Operativo',
    origin: 'Google AI Studio',
    decision: 'Se queda',
    notes: 'Scaner CPU Lazer en skner18@gmail.com con fondo Matrix azul neón y bot de alertas diblokbot supervisado por scaner@muse.ai.',
    nextStep: 'Integrar reglas reales de monitoreo en backend sin exponer credenciales.',
  },
  {
    id: 'app-pulsomotor',
    name: 'PulsoMotor / RobotControl',
    category: 'Robótica / Bluetooth',
    origin: 'Google AI Studio',
    url: 'https://panelapps.base44.app/',
    decision: 'Se queda',
    notes: 'Panel de control Arduino vía Bluetooth (máx. 60% velocidad, 70% potencia, sensor de distancia 25 cm, temp. 70 °C) con alertas a #alertas-robot.',
    nextStep: 'Completar credenciales Client ID/Secret del conector PulsoMotor Slack en el editor.',
  },
  {
    id: 'app-reloj-hex',
    name: 'Reloj Hexadecimal Áureo (#23)',
    category: 'Utilidades / Tiempo',
    origin: 'Google AI Studio',
    decision: 'Se queda',
    notes: 'App #23 completada durante la revisión top-to-bottom del inventario de 36 apps.',
    nextStep: 'Conservar como módulo estable e integrar utilidades hex compartidas.',
  },
  {
    id: 'app-medai-lab',
    name: 'Laboratorio MedAI / PharmAI Studio (#24)',
    category: 'Salud / Laboratorio',
    origin: 'Google AI Studio',
    decision: 'Se queda',
    notes: 'App #24 revisada y completada en la auditoría del 2026-12-05.',
    nextStep: 'Validar si absorbe o reemplaza el prototipo previo MedGen AI.',
  },
  {
    id: 'app-cliente-rest',
    name: 'Cliente API REST Pro',
    category: 'Herramienta HTTP',
    origin: 'Google AI Studio',
    decision: 'Se queda',
    notes: 'Cliente HTML autónomo para GET, POST, PUT y DELETE con medición de estado y tiempo (verificado 200 OK).',
    nextStep: 'Mantener como herramienta de diagnóstico rápido para los endpoints /api/*.',
  },
  {
    id: 'app-scaner-pulse',
    name: 'ScanerPulse',
    category: 'Finanzas / Cripto',
    origin: 'Google AI Studio',
    decision: 'Se queda',
    notes: 'Escáner de cripto en vivo; actualmente muestra variaciones estáticas en +0.00%.',
    nextStep: 'Conectar a una API de mercado en tiempo real desde el servidor.',
  },
  {
    id: 'app-demonio-ai',
    name: 'Demonio AI',
    category: 'Voz e Historias',
    origin: 'Google AI Studio',
    decision: 'Pendiente',
    notes: 'Laboratorio de voz e historias con errores 503 de demanda en modo demo.',
    nextStep: 'Evaluar si se conecta con Gemini Live/TTS real o se fusiona con Motor BETA.',
  },
  {
    id: 'app-scanner-sin-limites',
    name: 'Scanner Sin Límites / Super IA Gemini Plus Áurea',
    category: 'Bits, Hex y Metadatos',
    origin: 'Google AI Studio',
    decision: 'Se queda',
    notes: 'Procesamiento de bits, hexadecimal y análisis técnico de metadatos.',
    nextStep: 'Evaluar fusión con Cubo Hexadecimal Matrix y HexaGate en un único módulo técnico.',
  },
  {
    id: 'app-motor-beta',
    name: 'Motor BETA',
    category: 'Multimodal',
    origin: 'Google AI Studio',
    decision: 'Se fusiona',
    notes: 'Herramientas estilo asistente para imágenes, voz y código.',
    nextStep: 'Integrar sus herramientas activas dentro del núcleo Scaner Muse.',
  },
  {
    id: 'app-vibe-ai',
    name: 'Vibe AI',
    category: 'Motor Literario',
    origin: 'Google AI Studio',
    decision: 'Pendiente',
    notes: 'Generación literaria y narrativa guiada.',
    nextStep: 'Definir si permanece independiente o se integra como modo creativo en Scaner Muse.',
  },
  {
    id: 'app-freebook',
    name: 'Freebook',
    category: 'Red Social',
    origin: 'Google AI Studio',
    decision: 'Pendiente',
    notes: 'Prototipo de red social con login.',
    nextStep: 'Renombrar y presentar con marca e identidad propias antes de publicar.',
  },
  {
    id: 'app-medgen-ai',
    name: 'MedGen AI',
    category: 'Salud / Generación',
    origin: 'Google AI Studio',
    decision: 'Pendiente',
    notes: 'Prototipo especializado listado en el inventario de 37 apps.',
    nextStep: 'Revisar alcance y consolidar junto a Laboratorio MedAI (#24).',
  },
  {
    id: 'app-aegispay',
    name: 'AegisPay',
    category: 'Pagos',
    origin: 'Google AI Studio',
    decision: 'Pendiente',
    notes: 'Módulo de pagos listado en el inventario.',
    nextStep: 'Decidir si se integra como pasarela compartida para IA WebLevo y MSNcorreodigital.',
  },
  {
    id: 'app-drive-sync',
    name: 'Scanner Cloud Drive Sync',
    category: 'Almacenamiento',
    origin: 'Google AI Studio',
    decision: 'Se borra',
    notes: 'Sincronización automática con Google Drive; desactivada por regla de privacidad local-only de Andrea.',
    nextStep: 'Mantener todo el historial en localStorage sin enviar datos a Google Drive.',
  },
  {
    id: 'app-sofi-ai',
    name: 'Sofi AI',
    category: 'Asistente',
    origin: 'Google AI Studio',
    decision: 'Pendiente',
    notes: 'Asistente conversacional secundario.',
    nextStep: 'Revisar si aporta funciones distintas a Scaner Muse.',
  },
  {
    id: 'app-cubo-hex',
    name: 'Cubo Hexadecimal Matrix / HexaGate',
    category: 'Utilidades Hex',
    origin: 'Google AI Studio',
    decision: 'Se fusiona',
    notes: 'Herramientas de inspección hexadecimal.',
    nextStep: 'Consolidar bajo Scanner Sin Límites.',
  },
  {
    id: 'app-weft',
    name: 'Weft (Google AI Studio)',
    category: 'Entorno Sin API Manual',
    origin: 'Google AI Studio',
    decision: 'Se queda',
    notes: 'Entorno nativo donde Gemini genera y previsualiza sin configurar una API key manual en cliente.',
    nextStep: 'Usar como entorno de prototipado rápido antes de exportar a GitHub.',
  },
];

export const INITIAL_BLUEPRINTS: ProjectBlueprint[] = [
  {
    id: 'bp-scaner-core',
    name: 'Núcleo Scaner Muse',
    ownerEmail: 'skner18@gmail.com',
    companionEmail: 'scaner@muse.ai',
    stack: 'React 19 · TypeScript · Express · @google/genai',
    status: 'En construcción',
    updatedAt: 'Hoy, 21:55',
    notes:
      'Arquitectura base para chat de desarrollo, limpieza modular de archivos y catálogo de modelos Gemini con proxy seguro en el servidor.',
    files: [
      {
        name: 'src/services/geminiProxy.ts',
        language: 'typescript',
        content: `export async function requestRefactor(payload: {
  fileName: string;
  content: string;
  mode: 'clean' | 'audit' | 'types' | 'performance';
}) {
  const response = await fetch('/api/refactor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'No se pudo completar la refactorización.');
  }
  return response.json();
}`,
      },
    ],
  },
  {
    id: 'bp-workspace-sync',
    name: 'Conector Workspace & Datos',
    ownerEmail: 'skner18@gmail.com',
    companionEmail: 'scaner@muse.ai',
    stack: 'React · TypeScript · Tailwind CSS v4',
    status: 'Revisión',
    updatedAt: 'Ayer, 18:20',
    notes:
      'Módulo preparado para estandarizar formularios, validación de esquemas y exportación limpia de archivos generados.',
    files: [
      {
        name: 'src/utils/exportFile.ts',
        language: 'typescript',
        content: `export function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}`,
      },
    ],
  },
];
