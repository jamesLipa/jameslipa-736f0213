const images = import.meta.glob("@/assets/categories/*.webp", {
  eager: true,
  import: "default",
}) as Record<string, string>;

function imageFor(slug: string): string {
  const key = Object.keys(images).find((k) => k.endsWith(`/${slug}.webp`));
  return (key && images[key]) || "";
}

export type CategoryGroup = "negocios" | "creativo" | "estilo" | "entretenimiento";

export const GROUPS: { id: CategoryGroup | "all"; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "negocios", label: "Negocios / Tecnología" },
  { id: "creativo", label: "Creativo / Media" },
  { id: "estilo", label: "Estilo de vida" },
  { id: "entretenimiento", label: "Entretenimiento / Marcas" },
];

export type MicroTask = {
  id: string;
  title: string;
  prompt: string;
  minutes: number;
  xp: number;
};

export type Category = {
  slug: string;
  number: number;
  name: string;
  description: string;
  group: CategoryGroup;
  image: string;
  tasks: MicroTask[];
};

type RawCategory = [slug: string, name: string, description: string, group: CategoryGroup, challenge: string];

const RAW: RawCategory[] = [
  ["negocios", "Negocios", "Convierte una idea en una oportunidad que puedas construir.", "negocios", "Escribe en una frase el problema que resuelve tu negocio."],
  ["tecnologia", "Tecnología (IA)", "Explora herramientas para crear, automatizar y transformar ideas.", "negocios", "Elige una herramienta de IA y describe una tarea que automatizarías."],
  ["software", "Software", "Convierte una necesidad en una solución digital que pueda crecer.", "negocios", "Describe la función principal de tu app en una sola frase."],
  ["inversiones", "Inversiones", "Explora oportunidades, estrategia, riesgo y crecimiento de capital.", "negocios", "Define tu meta de capital y en cuánto tiempo quieres lograrla."],
  ["emprendimiento", "Emprendimiento", "Lleva una idea desde el concepto hasta una propuesta de valor real.", "negocios", "Escribe tu propuesta de valor en menos de 15 palabras."],
  ["contenido", "Contenido", "Transforma ideas en contenido capaz de conectar con una audiencia.", "creativo", "Propón 3 ideas de contenido para tu primera semana."],
  ["musica", "Música", "Lleva un concepto musical desde la idea hacia una experiencia real.", "creativo", "Describe el sonido de tu proyecto con 3 palabras y 1 referencia."],
  ["arte", "Arte", "Convierte expresión, identidad y creatividad en una propuesta propia.", "creativo", "Describe la emoción que quieres provocar con tu obra."],
  ["diseno", "Diseño", "Diseña experiencias visuales que comuniquen una idea con intención.", "creativo", "Elige 3 colores y una tipografía que representen tu idea."],
  ["filmmaking", "Filmmaking", "Convierte una historia en una experiencia visual que pueda crecer.", "creativo", "Escribe la sinopsis de tu historia en 2 líneas."],
  ["fotografia", "Fotografía", "Captura una idea y conviértela en una identidad visual reconocible.", "creativo", "Define el estilo visual de tu primera sesión."],
  ["modelaje", "Modelaje", "Construye una identidad visual y una propuesta profesional.", "creativo", "Describe la imagen profesional que quieres proyectar."],
  ["media", "Media", "Convierte ideas, formatos y audiencias en experiencias de comunicación.", "creativo", "Propón el formato de tu primer episodio o publicación."],
  ["viajes", "Viajes", "Transforma destinos y experiencias en proyectos que conecten personas.", "estilo", "Elige un destino y la experiencia que diseñarías ahí."],
  ["hospedaje", "Hospedaje", "Diseña experiencias de hospitalidad alrededor del servicio y comunidad.", "estilo", "Describe el detalle que haría inolvidable una estancia."],
  ["wellness", "Wellness", "Construye experiencias enfocadas en bienestar y calidad de vida.", "estilo", "Define el hábito de bienestar central de tu propuesta."],
  ["fitness", "Fitness", "Construye una propuesta alrededor del movimiento y rendimiento.", "estilo", "Diseña un reto de 7 días para tu comunidad."],
  ["pets", "Pets", "Convierte el cuidado de mascotas en ideas con propósito y valor.", "estilo", "Describe el servicio que crearías para dueños de mascotas."],
  ["gastronomia", "Gastronomía", "Transforma sabor, concepto y experiencia en un proyecto propio.", "estilo", "Describe tu platillo firma y la historia detrás."],
  ["restaurantes", "Restaurantes", "Transforma gastronomía y servicio en una experiencia memorable.", "entretenimiento", "Define el concepto y el ambiente de tu restaurante."],
  ["terrazas", "Terrazas", "Crea espacios y experiencias sociales que conecten personas.", "entretenimiento", "Describe la experiencia de un atardecer en tu terraza."],
  ["bares", "Bares", "Construye experiencias de hospitalidad, identidad y comunidad.", "entretenimiento", "Crea el nombre y concepto de tu coctel insignia."],
  ["clubs", "Clubs", "Convierte música y entretenimiento en una experiencia propia.", "entretenimiento", "Define el line-up soñado para tu noche de apertura."],
  ["venues", "Venues", "Transforma espacios y eventos en experiencias para comunidades.", "entretenimiento", "Describe el primer evento que harías en tu espacio."],
  ["artistas-posicionados", "Artistas Posicionados", "Explora oportunidades y colaboraciones alrededor del talento.", "entretenimiento", "Elige un artista y la colaboración que le propondrías."],
  ["marcas-posicionadas", "Marcas Posicionadas", "Conecta marcas consolidadas con ideas, proyectos y talento.", "entretenimiento", "Elige una marca y la idea que le presentarías."],
];

export const CATEGORIES: Category[] = RAW.map(([slug, name, description, group, challenge], i) => ({
  slug,
  number: i + 1,
  name,
  description,
  group,
  image: imageFor(slug),
  tasks: [
    { id: `${slug}:1`, title: "Aquí comienza", prompt: `Define quién eres y qué quieres crear en ${name}.`, minutes: 5, xp: 20 },
    { id: `${slug}:2`, title: "Mi idea", prompt: `Elige una idea de ${name} que quieras convertir en un proyecto real.`, minutes: 10, xp: 30 },
    { id: `${slug}:3`, title: "Dale identidad", prompt: "Ponle nombre, público y dirección a tu proyecto.", minutes: 15, xp: 40 },
    { id: `${slug}:4`, title: `Reto ${name}`, prompt: challenge, minutes: 20, xp: 60 },
  ],
}));

export const ANNUAL_MISSION_COUNT = 365;
export const ANNUAL_MISSION_XP = 40;

const ANNUAL_PHASES = [
  ["Raíz", "Reconoce tu punto de partida y lo que quieres transformar"],
  ["Referencias", "Observa referentes y encuentra tu propia dirección"],
  ["Identidad", "Define una voz y un estilo que puedas reconocer como tuyos"],
  ["Práctica", "Convierte la intención en práctica constante"],
  ["Prototipo", "Haz una primera versión concreta de tu proyecto"],
  ["Oferta", "Explica con claridad el valor que entregas a otras personas"],
  ["Audiencia", "Acércate a las personas que quieren lo que estás creando"],
  ["Lanzamiento", "Comparte tu trabajo y consigue retroalimentación real"],
  ["Sistemas", "Crea un proceso que puedas repetir sin perder calidad"],
  ["Alianzas", "Busca colaboraciones que multipliquen el alcance de tu proyecto"],
  ["Crecimiento", "Mide resultados y mejora lo que sí funciona"],
  ["Legado", "Consolida tu aprendizaje y compártelo con la comunidad"],
] as const;

const ANNUAL_ACTIONS = [
  ["Primera pista", "Observa una referencia y anota qué puedes aprender de ella sin copiarla."],
  ["Idea concreta", "Escribe una idea pequeña que puedas convertir hoy en una acción observable."],
  ["Manos a la obra", "Crea un borrador, boceto, lista o prueba sencilla de tu idea."],
  ["Ojos externos", "Pide una opinión específica a una persona y registra lo más útil que te diga."],
  ["Mejora visible", "Cambia un detalle de tu borrador usando lo que aprendiste y explica por qué."],
  ["Compártelo", "Presenta tu avance a alguien o publícalo en el canal que elijas."],
  ["Cierra el ciclo", "Revisa tu avance, registra un aprendizaje y define el siguiente paso."],
] as const;

/** One deterministic mission from the 365-day journey of a category. */
export function annualMission(slug: string, day: number): MicroTask | undefined {
  const category = getCategory(slug);
  if (!category || !Number.isInteger(day) || day < 1 || day > ANNUAL_MISSION_COUNT) return undefined;
  const phase = ANNUAL_PHASES[Math.min(ANNUAL_PHASES.length - 1, Math.floor((day - 1) / 32))]!;
  const action = ANNUAL_ACTIONS[(day - 1) % ANNUAL_ACTIONS.length]!;
  const anchor = category.tasks[(day - 1) % category.tasks.length]!;
  return {
    id: `${slug}:365:${day}`,
    title: `Día ${String(day).padStart(3, "0")} · ${action[0]}`,
    prompt: `${phase[1]} en ${category.name}. ${action[1]} Retoma este reto: “${anchor.prompt}”. Escribe qué hiciste y qué aprendiste.`,
    minutes: [10, 15, 20][(day - 1) % 3]!,
    xp: ANNUAL_MISSION_XP,
  };
}

export function annualMissionsFor(slug: string): MicroTask[] {
  return Array.from({ length: ANNUAL_MISSION_COUNT }, (_, i) => annualMission(slug, i + 1)!);
}

export function getCategory(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function findTask(taskId: string): { category: Category; task: MicroTask; index: number } | undefined {
  const slug = taskId.split(":")[0] ?? "";
  const category = getCategory(slug);
  if (!category) return undefined;
  const index = category.tasks.findIndex((t) => t.id === taskId);
  const task = category.tasks[index];
  if (!task) return undefined;
  return { category, task, index };
}

export type Plan = {
  id: string;
  number: number;
  name: string;
  tagline: string;
  priceMXN: number;
  xpReward: number;
  tone: "mint" | "teal" | "gold" | "green" | "black";
  perks: string[];
};

export const PLANS: Plan[] = [
  { id: "probadita", number: 1, name: "Probadita", tagline: "Tu primera puerta al universo", priceMXN: 2999, xpReward: 250, tone: "mint", perks: ["Llave de acceso a la comunidad", "Atención personalizada", "+250 XP de bienvenida"] },
  { id: "luna", number: 2, name: "LUNA by James Lipa", tagline: "Edición firmada por James Lipa", priceMXN: 3999, xpReward: 400, tone: "teal", perks: ["Llave de acceso a la comunidad", "Atención personalizada", "+400 XP de bienvenida"] },
  { id: "goldessence", number: 3, name: "GOLDESSENCE", tagline: "La esencia dorada", priceMXN: 4200, xpReward: 500, tone: "gold", perks: ["Llave de acceso a la comunidad", "Atención personalizada", "+500 XP de bienvenida"] },
  { id: "greenessence", number: 4, name: "GREENESSENCE", tagline: "La esencia verde", priceMXN: 5999, xpReward: 750, tone: "green", perks: ["Llave de acceso a la comunidad", "Atención personalizada", "+750 XP de bienvenida"] },
  { id: "blackessence", number: 5, name: "BLACKESSENCE", tagline: "La esencia máxima", priceMXN: 15999, xpReward: 1500, tone: "black", perks: ["Llave de acceso a la comunidad", "Atención personalizada", "+1,500 XP de bienvenida"] },
];

export function getPlan(id: string): Plan | undefined {
  return PLANS.find((p) => p.id === id);
}

const IG_URL = "https://instagram.com/jamesxlipa";

/** Store items. `url` = already open: tapping opens it and gives the one-time XP. */
export const COMING_SOON: { id: string; name: string; emoji: string; url?: string }[] = [
  { id: "viajes", name: "Viajes", emoji: "✈️", url: IG_URL },
  { id: "ropa", name: "Ropa casual urbana", emoji: "🧢" },
  // TODO: replace with the music platform links once the user shares them.
  { id: "musica", name: "Música digital", emoji: "🎧", url: IG_URL },
  { id: "arte", name: "Arte", emoji: "🎨", url: IG_URL },
  { id: "albums", name: "Álbumes físicos", emoji: "💿" },
];

export type Level = { level: number; name: string; minXp: number };

export const LEVELS: Level[] = [
  { level: 1, name: "EXPLORER", minXp: 0 },
  { level: 2, name: "CREATOR", minXp: 680 },
  { level: 3, name: "BUILDER", minXp: 1500 },
  { level: 4, name: "LAUNCHER", minXp: 3000 },
  { level: 5, name: "VISIONARY", minXp: 5500 },
  { level: 6, name: "LEGEND", minXp: 9000 },
];

/** How personalized missions feel at each level: focus, difficulty and time ranges. */
export type LevelMissionStyle = {
  level: number;
  focus: string;
  tagline: string;
  brief: string;
  microMinutes: [number, number];
  missionMinutes: [number, number];
  steps: number;
};

export const LEVEL_MISSIONS: LevelMissionStyle[] = [
  {
    level: 1,
    focus: "Descubrir",
    tagline: "Explora la categoría y encuentra tu idea",
    brief: "Recién empieza. Misiones para explorar la categoría, encontrar referentes y aterrizar su primera idea. Lenguaje sencillo, sin tecnicismos, cero presión.",
    microMinutes: [5, 10],
    missionMinutes: [15, 25],
    steps: 3,
  },
  {
    level: 2,
    focus: "Crear",
    tagline: "Haz tu primera pieza o borrador",
    brief: "Ya tiene una idea. Misiones para producir su primera pieza, borrador o prototipo y darle una identidad propia.",
    microMinutes: [5, 12],
    missionMinutes: [20, 35],
    steps: 3,
  },
  {
    level: 3,
    focus: "Construir",
    tagline: "Dale estructura a tu proyecto",
    brief: "Ya creó algo. Misiones para convertirlo en un proyecto con estructura: proceso, oferta, calendario y presupuesto básico.",
    microMinutes: [8, 15],
    missionMinutes: [25, 45],
    steps: 4,
  },
  {
    level: 4,
    focus: "Lanzar",
    tagline: "Muéstralo al mundo y consigue tus primeros resultados",
    brief: "Su proyecto tiene forma. Misiones para lanzarlo: primeras personas usuarias o clientes, retroalimentación real, contenido de lanzamiento y ventas iniciales.",
    microMinutes: [10, 15],
    missionMinutes: [30, 60],
    steps: 4,
  },
  {
    level: 5,
    focus: "Escalar",
    tagline: "Crece con alianzas, métricas y marca",
    brief: "Ya lanzó. Misiones estratégicas para crecer: alianzas, métricas clave, posicionamiento de marca, nuevos mercados y sistemas que funcionen sin depender solo de la persona.",
    microMinutes: [10, 20],
    missionMinutes: [40, 75],
    steps: 5,
  },
  {
    level: 6,
    focus: "Trascender",
    tagline: "Lidera, inspira y deja huella",
    brief: "Nivel máximo. Misiones de alto impacto: liderazgo, mentoría a la comunidad, colaboraciones de gran escala y construir un legado en la categoría.",
    microMinutes: [10, 20],
    missionMinutes: [45, 90],
    steps: 5,
  },
];

export type Achievement = { id: string; name: string; description: string; icon: string };

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-step", name: "Primer paso", description: "Completa tu primera micro tarea", icon: "🚀" },
  { id: "first-category", name: "Categoría dominada", description: "Completa las 4 tareas de una categoría", icon: "🏆" },
  { id: "explorer-5", name: "Explorador", description: "Avanza en 5 categorías distintas", icon: "🧭" },
  { id: "streak-3", name: "En llamas", description: "Racha de 3 días", icon: "🔥" },
  { id: "streak-7", name: "Imparable", description: "Racha de 7 días", icon: "⚡" },
  { id: "first-purchase", name: "Ya estoy dentro", description: "Completa tu primer registro", icon: "🔑" },
  { id: "level-3", name: "Builder", description: "Alcanza el nivel 03", icon: "💎" },
  { id: "ai-first", name: "A tu medida", description: "Completa tu primera misión personalizada", icon: "✨" },
  { id: "annual-first", name: "Rumbo 365", description: "Completa tu primera misión del reto 365", icon: "🧭" },
  { id: "annual-category", name: "Un año de creación", description: "Completa las 365 misiones de una categoría", icon: "🌟" },
  { id: "all-categories", name: "Universo completo", description: "Completa el reto 365 en las 26 categorías", icon: "🪐" },
];

/** Shown on every registration plan, the cart and checkout. */
export const PAYMENT_FACILITIES = {
  title: "Facilidades de pago disponibles",
  detail: "Pregunta por las opciones de pago de tu plan por WhatsApp.",
};

/** Payment periods requested by the community. Prices are intentionally not invented. */
export const MEMBERSHIP_PERIODS = ["Semana", "Quincena", "Mensualidad", "Trimestre", "Semestre", "Anualidad"] as const;

export const CONTACT = {
  whatsapp: "5213312345233",
  whatsappGreeting: "Hola, vengo de la app de James Lipa | Global Community y quiero más información.",
  termsUrl: "https://jameslipa.com/terms.html",
  phone: "+523314020122",
  instagram: "jamesxlipa",
  /** Facebook page username for Messenger (m.me). Empty = hide Messenger button. */
  facebook: "",
  joinMessage: "Hola, quiero unirme a James Lipa | Global Community. ¿Cómo me registro?",
};
