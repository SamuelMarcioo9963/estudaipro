import { NivelInfo, ConquistaItem, PerfilStats } from '../types';

// Tabelas de Níveis de Experiência
export interface DefinicaoNivel {
  nivel: number;
  titulo: string;
  xpMinimo: number;
  xpMaximo: number;
  icone: string;
  corBadge: string;
  beneficio: string;
}

export const NIVEIS_SISTEMA: DefinicaoNivel[] = [
  {
    nivel: 1,
    titulo: 'Calouro dos Estudos',
    xpMinimo: 0,
    xpMaximo: 100,
    icone: '🌱',
    corBadge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    beneficio: 'Iniciou a jornada de retenção ativa com SM-2',
  },
  {
    nivel: 2,
    titulo: 'Aprendiz Focado',
    xpMinimo: 100,
    xpMaximo: 250,
    icone: '📖',
    corBadge: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20',
    beneficio: 'Ritmo inicial de estudos estabelecido',
  },
  {
    nivel: 3,
    titulo: 'Praticante SM-2',
    xpMinimo: 250,
    xpMaximo: 450,
    icone: '⚡',
    corBadge: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
    beneficio: 'Repetições espaçadas automatizadas e eficientes',
  },
  {
    nivel: 4,
    titulo: 'Mente Brilhante',
    xpMinimo: 450,
    xpMaximo: 750,
    icone: '🧠',
    corBadge: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
    beneficio: 'Consolidação de memória de longo prazo',
  },
  {
    nivel: 5,
    titulo: 'Mestre da Retenção',
    xpMinimo: 750,
    xpMaximo: 1200,
    icone: '🔥',
    corBadge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    beneficio: 'Alta constância e taxa de acertos em flashcards',
  },
  {
    nivel: 6,
    titulo: 'Erudito Acadêmico',
    xpMinimo: 1200,
    xpMaximo: 1800,
    icone: '🎓',
    corBadge: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
    beneficio: 'Domínio consolidado dos conceitos curriculares',
  },
  {
    nivel: 7,
    titulo: 'Prodígio da Memória',
    xpMinimo: 1800,
    xpMaximo: 2600,
    icone: '💎',
    corBadge: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
    beneficio: 'Capacidade analítica e retenção de ponta',
  },
  {
    nivel: 8,
    titulo: 'Cientista Cognitivo',
    xpMinimo: 2600,
    xpMaximo: 3600,
    icone: '🚀',
    corBadge: 'bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/20',
    beneficio: 'Superação contínua da curva de esquecimento de Ebbinghaus',
  },
  {
    nivel: 9,
    titulo: 'Estrategista Supremo',
    xpMinimo: 3600,
    xpMaximo: 5000,
    icone: '👑',
    corBadge: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    beneficio: 'Prontidão total para provas e avaliações de alto rendimento',
  },
  {
    nivel: 10,
    titulo: 'Lenda dos Estudos',
    xpMinimo: 5000,
    xpMaximo: 10000,
    icone: '🌟',
    corBadge: 'bg-amber-500/20 text-amber-500 dark:text-amber-300 border-amber-500/40 shadow-sm',
    beneficio: 'Nível lendário alcançado: referência máxima em disciplina!',
  },
];

// Cálculo de Informações de Nível baseado no XP acumulado
export function calcularNivelInfo(xpTotal: number = 0): NivelInfo {
  const xp = Math.max(0, xpTotal);
  let defAtual = NIVEIS_SISTEMA[0];

  for (let i = NIVEIS_SISTEMA.length - 1; i >= 0; i--) {
    if (xp >= NIVEIS_SISTEMA[i].xpMinimo) {
      defAtual = NIVEIS_SISTEMA[i];
      break;
    }
  }

  const xpBaseNivel = defAtual.xpMinimo;
  const xpProximoNivel = defAtual.xpMaximo;
  const xpNecessarioNoNivel = Math.max(1, xpProximoNivel - xpBaseNivel);
  const xpAtualNoNivel = Math.min(xpNecessarioNoNivel, Math.max(0, xp - xpBaseNivel));
  const porcentagem = Math.min(100, Math.round((xpAtualNoNivel / xpNecessarioNoNivel) * 100));

  return {
    nivel: defAtual.nivel,
    titulo: defAtual.titulo,
    icone: defAtual.icone,
    corBadge: defAtual.corBadge,
    xpBaseNivel,
    xpProximoNivel,
    xpAtualNoNivel,
    xpNecessarioNoNivel,
    porcentagem,
    beneficio: defAtual.beneficio,
  };
}

// Cálculo da frequência e ofensiva de estudos
export function calcularNovoStreak(
  ultimoDiaEstudo?: string,
  streakAtual: number = 0
): {
  novoStreak: number;
  primeiroEstudoHoje: boolean;
  estudouHoje: boolean;
  diasDiferenca: number;
} {
  const hoje = new Date().toISOString().split('T')[0];

  if (!ultimoDiaEstudo) {
    return {
      novoStreak: 1,
      primeiroEstudoHoje: true,
      estudouHoje: true,
      diasDiferenca: 0,
    };
  }

  if (ultimoDiaEstudo === hoje) {
    return {
      novoStreak: Math.max(1, streakAtual),
      primeiroEstudoHoje: false,
      estudouHoje: true,
      diasDiferenca: 0,
    };
  }

  // Compara com a data de ontem
  const hojeData = new Date(hoje + 'T00:00:00');
  const ultimoData = new Date(ultimoDiaEstudo + 'T00:00:00');
  const diffTime = Math.abs(hojeData.getTime() - ultimoData.getTime());
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 1) {
    // Estudou ontem: incrementa streak!
    return {
      novoStreak: (streakAtual || 0) + 1,
      primeiroEstudoHoje: true,
      estudouHoje: true,
      diasDiferenca: 1,
    };
  } else {
    // Perdeu mais de 1 dia: reseta streak para 1 hoje
    return {
      novoStreak: 1,
      primeiroEstudoHoje: true,
      estudouHoje: true,
      diasDiferenca: diffDays,
    };
  }
}

// Formatar tempo acumulado de estudo (ex: 2h 45m ou 35 min)
export function formatarTempoEstudo(minutosTotais: number = 0): string {
  const mins = Math.max(0, Math.round(minutosTotais));
  if (mins === 0) return '0 min';
  const horas = Math.floor(mins / 60);
  const minutos = mins % 60;
  if (horas === 0) return `${minutos} min`;
  if (minutos === 0) return `${horas}h`;
  return `${horas}h ${minutos}m`;
}

// Lista canônica de Conquistas (Badges) do sistema
export interface DefinicaoConquista {
  id: string;
  titulo: string;
  descricao: string;
  icone: string;
  xpRecompensa: number;
  categoria: 'cards' | 'tempo' | 'streak' | 'nivel' | 'estudo';
  verificar: (stats: PerfilStats, infoNivel: NivelInfo) => { desbloqueada: boolean; progresso: number; meta: number };
}

export const CONQUISTAS_SISTEMA: DefinicaoConquista[] = [
  {
    id: 'primeiro_card',
    titulo: 'Primeiro Flashcard',
    descricao: 'Revisou seu primeiro flashcard no SM-2',
    icone: '🌱',
    xpRecompensa: 25,
    categoria: 'cards',
    verificar: (stats) => ({
      desbloqueada: (stats.totalCardsRevisados || 0) >= 1,
      progresso: Math.min(1, stats.totalCardsRevisados || 0),
      meta: 1,
    }),
  },
  {
    id: 'chama_acesa',
    titulo: 'Chama Acesa',
    descricao: 'Estudou por 2 dias seguidos',
    icone: '🔥',
    xpRecompensa: 30,
    categoria: 'streak',
    verificar: (stats) => ({
      desbloqueada: (stats.streakDias || 0) >= 2,
      progresso: Math.min(2, stats.streakDias || 0),
      meta: 2,
    }),
  },
  {
    id: 'habito_formado',
    titulo: 'Hábito Formado',
    descricao: 'Alcançou uma sequência de 3 dias seguidos de estudo',
    icone: '⚡',
    xpRecompensa: 60,
    categoria: 'streak',
    verificar: (stats) => ({
      desbloqueada: (stats.streakDias || 0) >= 3,
      progresso: Math.min(3, stats.streakDias || 0),
      meta: 3,
    }),
  },
  {
    id: 'semana_imparavel',
    titulo: 'Semana Imparável',
    descricao: 'Manteve a ofensiva de estudos ativa por 7 dias seguidos',
    icone: '🏆',
    xpRecompensa: 150,
    categoria: 'streak',
    verificar: (stats) => ({
      desbloqueada: (stats.streakDias || 0) >= 7,
      progresso: Math.min(7, stats.streakDias || 0),
      meta: 7,
    }),
  },
  {
    id: 'revisor_dez',
    titulo: 'Memória Ativa',
    descricao: 'Revisou 10 flashcards utilizando repetição espaçada',
    icone: '🃏',
    xpRecompensa: 50,
    categoria: 'cards',
    verificar: (stats) => ({
      desbloqueada: (stats.totalCardsRevisados || 0) >= 10,
      progresso: Math.min(10, stats.totalCardsRevisados || 0),
      meta: 10,
    }),
  },
  {
    id: 'revisor_vinte_cinco',
    titulo: 'Rumo ao Topo',
    descricao: 'Revisou 25 flashcards no sistema',
    icone: '⚡',
    xpRecompensa: 80,
    categoria: 'cards',
    verificar: (stats) => ({
      desbloqueada: (stats.totalCardsRevisados || 0) >= 25,
      progresso: Math.min(25, stats.totalCardsRevisados || 0),
      meta: 25,
    }),
  },
  {
    id: 'revisor_cinquenta',
    titulo: 'Mestre dos Flashcards',
    descricao: 'Revisou 50 flashcards no sistema',
    icone: '🧠',
    xpRecompensa: 150,
    categoria: 'cards',
    verificar: (stats) => ({
      desbloqueada: (stats.totalCardsRevisados || 0) >= 50,
      progresso: Math.min(50, stats.totalCardsRevisados || 0),
      meta: 50,
    }),
  },
  {
    id: 'revisor_cem',
    titulo: 'Centurião do Conhecimento',
    descricao: 'Revisou 100 flashcards acumulados',
    icone: '👑',
    xpRecompensa: 300,
    categoria: 'cards',
    verificar: (stats) => ({
      desbloqueada: (stats.totalCardsRevisados || 0) >= 100,
      progresso: Math.min(100, stats.totalCardsRevisados || 0),
      meta: 100,
    }),
  },
  {
    id: 'revisor_duzentos_cinquenta',
    titulo: 'Enciclopédia Humana',
    descricao: 'Revisou 250 flashcards acumulados',
    icone: '💎',
    xpRecompensa: 500,
    categoria: 'cards',
    verificar: (stats) => ({
      desbloqueada: (stats.totalCardsRevisados || 0) >= 250,
      progresso: Math.min(250, stats.totalCardsRevisados || 0),
      meta: 250,
    }),
  },
  {
    id: 'revisor_quinhentos',
    titulo: 'Arquivo Vivo',
    descricao: 'Revisou 500 flashcards com repetição espaçada',
    icone: '🌟',
    xpRecompensa: 800,
    categoria: 'cards',
    verificar: (stats) => ({
      desbloqueada: (stats.totalCardsRevisados || 0) >= 500,
      progresso: Math.min(500, stats.totalCardsRevisados || 0),
      meta: 500,
    }),
  },
  // Conquistas de Tempo de Estudo Acumulado
  {
    id: 'tempo_30min',
    titulo: 'Iniciante do Foco',
    descricao: 'Acumulou 30 minutos de estudo focado',
    icone: '⏱️',
    xpRecompensa: 50,
    categoria: 'tempo',
    verificar: (stats) => {
      const mins = stats.tempoEstudoMinutos || Math.floor((stats.tempoEstudoSegundos || 0) / 60);
      return {
        desbloqueada: mins >= 30,
        progresso: Math.min(30, mins),
        meta: 30,
      };
    },
  },
  {
    id: 'tempo_2h',
    titulo: 'Sessão Intensa',
    descricao: 'Acumulou 2 horas de estudo ativo',
    icone: '⏳',
    xpRecompensa: 100,
    categoria: 'tempo',
    verificar: (stats) => {
      const mins = stats.tempoEstudoMinutos || Math.floor((stats.tempoEstudoSegundos || 0) / 60);
      return {
        desbloqueada: mins >= 120,
        progresso: Math.min(120, mins),
        meta: 120,
      };
    },
  },
  {
    id: 'tempo_5h',
    titulo: 'Hábito de Ferro',
    descricao: 'Acumulou 5 horas de estudo na plataforma',
    icone: '🛡️',
    xpRecompensa: 200,
    categoria: 'tempo',
    verificar: (stats) => {
      const mins = stats.tempoEstudoMinutos || Math.floor((stats.tempoEstudoSegundos || 0) / 60);
      return {
        desbloqueada: mins >= 300,
        progresso: Math.min(300, mins),
        meta: 300,
      };
    },
  },
  {
    id: 'tempo_10h',
    titulo: 'Imersão Universitária',
    descricao: 'Acumulou 10 horas de estudo ativo e revisões',
    icone: '📚',
    xpRecompensa: 350,
    categoria: 'tempo',
    verificar: (stats) => {
      const mins = stats.tempoEstudoMinutos || Math.floor((stats.tempoEstudoSegundos || 0) / 60);
      return {
        desbloqueada: mins >= 600,
        progresso: Math.min(600, mins),
        meta: 600,
      };
    },
  },
  {
    id: 'tempo_25h',
    titulo: 'Mestre da Concentração',
    descricao: 'Acumulou 25 horas de foco acadêmico',
    icone: '🧘',
    xpRecompensa: 600,
    categoria: 'tempo',
    verificar: (stats) => {
      const mins = stats.tempoEstudoMinutos || Math.floor((stats.tempoEstudoSegundos || 0) / 60);
      return {
        desbloqueada: mins >= 1500,
        progresso: Math.min(1500, mins),
        meta: 1500,
      };
    },
  },
  {
    id: 'tempo_50h',
    titulo: 'Lenda do Foco',
    descricao: 'Alcançou a marca histórica de 50 horas de estudo',
    icone: '🌌',
    xpRecompensa: 1000,
    categoria: 'tempo',
    verificar: (stats) => {
      const mins = stats.tempoEstudoMinutos || Math.floor((stats.tempoEstudoSegundos || 0) / 60);
      return {
        desbloqueada: mins >= 3000,
        progresso: Math.min(3000, mins),
        meta: 3000,
      };
    },
  },
  {
    id: 'tarefa_concluida',
    titulo: 'Na Disciplina',
    descricao: 'Concluiu pelo menos 3 tarefas do plano semanal de estudos',
    icone: '✅',
    xpRecompensa: 40,
    categoria: 'estudo',
    verificar: (stats) => ({
      desbloqueada: (stats.totalTarefasConcluidas || 0) >= 3,
      progresso: Math.min(3, stats.totalTarefasConcluidas || 0),
      meta: 3,
    }),
  },
  {
    id: 'topicos_dominados',
    titulo: 'Mente Afiada',
    descricao: 'Dominou 3 ou mais tópicos diferentes nas revisões',
    icone: '🎯',
    xpRecompensa: 80,
    categoria: 'estudo',
    verificar: (stats) => {
      const dom = stats.topicosDominados?.length || 0;
      return {
        desbloqueada: dom >= 3,
        progresso: Math.min(3, dom),
        meta: 3,
      };
    },
  },
  {
    id: 'nivel_tres',
    titulo: 'Evolução Acadêmica',
    descricao: 'Atingiu o Nível 3 (Praticante SM-2)',
    icone: '🚀',
    xpRecompensa: 100,
    categoria: 'nivel',
    verificar: (_, infoNivel) => ({
      desbloqueada: infoNivel.nivel >= 3,
      progresso: Math.min(3, infoNivel.nivel),
      meta: 3,
    }),
  },
  {
    id: 'nivel_cinco',
    titulo: 'Mestre da Retenção',
    descricao: 'Atingiu o Nível 5 no Estuda.ai',
    icone: '🌟',
    xpRecompensa: 250,
    categoria: 'nivel',
    verificar: (_, infoNivel) => ({
      desbloqueada: infoNivel.nivel >= 5,
      progresso: Math.min(5, infoNivel.nivel),
      meta: 5,
    }),
  },
];

// Obter todas as conquistas formatadas com estado de desbloqueio para exibição
export function obterConquistasFormatadas(stats: PerfilStats): ConquistaItem[] {
  const infoNivel = calcularNivelInfo(stats.xp || 0);
  const idsDesbloqueadas = new Set(stats.conquistas || []);

  return CONQUISTAS_SISTEMA.map((item) => {
    const { desbloqueada, progresso, meta } = item.verificar(stats, infoNivel);
    const estaDesbloqueada = idsDesbloqueadas.has(item.id) || desbloqueada;

    return {
      id: item.id,
      titulo: item.titulo,
      descricao: item.descricao,
      icone: item.icone,
      xpRecompensa: item.xpRecompensa,
      categoria: item.categoria,
      desbloqueada: estaDesbloqueada,
      progressoAtual: progresso,
      progressoMeta: meta,
    };
  });
}

// Avaliar novas conquistas que ainda não haviam sido salvas
export function avaliarNovasConquistas(
  statsAtualizadas: PerfilStats
): { novasConquistas: DefinicaoConquista[]; xpBonusTotal: number } {
  const infoNivel = calcularNivelInfo(statsAtualizadas.xp || 0);
  const jaDesbloqueadas = new Set(statsAtualizadas.conquistas || []);
  const novas: DefinicaoConquista[] = [];
  let xpBonusTotal = 0;

  for (const item of CONQUISTAS_SISTEMA) {
    if (!jaDesbloqueadas.has(item.id)) {
      const { desbloqueada } = item.verificar(statsAtualizadas, infoNivel);
      if (desbloqueada) {
        novas.push(item);
        xpBonusTotal += item.xpRecompensa;
      }
    }
  }

  return { novasConquistas: novas, xpBonusTotal };
}
