export type AreaCurso =
  | 'Administração e Negócios'
  | 'Finanças'
  | 'Tecnologia, Dados e IA'
  | 'Saúde'
  | 'Direito e Gestão Pública'
  | 'Engenharias e Exatas'
  | 'Educação e Licenciaturas'
  | 'Artes e Design'
  | 'Outra';

export interface UserProfile {
  uid: string;
  nome: string;
  email: string;
  instituicao?: string;
  curso: string;
  areaCurso?: AreaCurso | string;
  semestre: string;
  metaHorasComplementares?: number;
  horasIniciais?: number;
  plano?: 'Grátis' | 'Pro';
  dataAceiteTermos?: string;
  criadoEm?: string;
  metaHorasSemanais?: number;
  favoritosIA?: string[];
  favoritosCursos?: string[];
  trilhas?: Record<string, string[]>;
  createdAt?: string;
}

export interface FeedbackContato {
  id?: string;
  tipo: 'Contato';
  nome: string;
  email: string;
  mensagem: string;
  criadoEm: string;
}

export interface Disciplina {
  id: string;
  nome: string;
  professor: string;
  cor: string;
  periodo?: string; // ex: "2026.2", "3º período"
  periodoId?: string;
  criadaEm?: string;
  createdAt?: string;
  excluidoEm?: string;
  excluidoDe?: string;
}

export interface Periodo {
  id: string;
  nome: string; // ex: "2026.2" ou "3º período"
  dataInicio?: string;
  dataFim?: string;
  atual: boolean; // só um por vez
  criadoEm?: string;
}

export interface GlossarioItem {
  termo: string;
  definicao: string;
  fonte: string;
}

export interface ConceitoItem {
  conceito: string;
  explicacao: string;
  fonte: string;
}

export interface PaginaMaterial {
  pagina: number;
  texto: string;
}

export interface SubtopicoMapa {
  titulo: string;
  pagina?: number | string;
  detalhe?: string;
}

export interface TopicoMapa {
  titulo: string;
  pagina?: number | string;
  subtopicos?: SubtopicoMapa[];
}

export interface MapaMentalNode {
  temaCentral: string;
  topicos: TopicoMapa[];
}

export interface Material {
  id: string;
  disciplinaId: string;
  titulo: string;
  caminhoArquivo?: string;
  urlDownload?: string;
  status: 'Enviando' | 'Processando' | 'Pronto' | 'Erro';
  mensagemErro?: string;
  paginas?: PaginaMaterial[];
  resumo: string[];
  glossario: GlossarioItem[];
  conceitosPrincipais?: ConceitoItem[];
  conceitos: ConceitoItem[];
  mapaMental?: MapaMentalNode;
  flashcardsGeradosCount?: number;
  criadoEm?: string;
  tipo?: 'pdf' | 'slides' | 'texto';
  textoExtraido?: string;
  data?: string;
  excluidoEm?: string;
  excluidoDe?: string;
}

export interface RespostaTreino {
  id?: string;
  topico: string;
  acertou: boolean;
  questaoId?: string;
  disciplinaId: string;
  materialId?: string;
  criadaEm: string;
}

export interface Prova {
  id: string;
  disciplinaId: string;
  titulo: string;
  data: string; // YYYY-MM-DD
  topicos?: string[];
  createdAt: string;
  disciplinaNome?: string;
  disciplinaCor?: string;
  periodoId?: string;
  excluidoEm?: string;
  excluidoDe?: string;
}

export interface Flashcard {
  id: string;
  disciplinaId: string;
  disciplina?: string;
  pergunta: string;
  resposta: string; // Resposta e explicação
  explicacao?: string;
  topico: string;
  origem: string;
  faseRevisao?: number; // 0: mesmo dia, 1: 3 dias, 2: 7 dias
  proximaRevisao: string; // ISO date string ou YYYY-MM-DD
  intervalo: number; // days
  repeticoes: number;
  facilidade: number; // SM-2 ease factor (starts at 2.5)
  acertosSeguidos?: number;
  criadoEm?: string;
  createdAt: string;
  excluidoEm?: string;
  excluidoDe?: string;
}

export interface PerfilStats {
  topicosDominados: string[];
  topicosComErro: string[];
  contagemUsoMensal: number;
  mesReferencia: string; // YYYY-MM
  updatedAt: string;
  // Gamificação, Frequência & Tempo de Foco
  xp?: number;
  nivel?: number;
  totalCardsRevisados?: number;
  tempoEstudoSegundos?: number;
  tempoEstudoMinutos?: number;
  streakDias?: number;
  ultimoDiaEstudo?: string; // YYYY-MM-DD
  conquistas?: string[];
  totalTarefasConcluidas?: number;
}

export interface NivelInfo {
  nivel: number;
  titulo: string;
  icone: string;
  corBadge: string;
  xpBaseNivel: number;
  xpProximoNivel: number;
  xpAtualNoNivel: number;
  xpNecessarioNoNivel: number;
  porcentagem: number;
  beneficio: string;
}

export interface ConquistaItem {
  id: string;
  titulo: string;
  descricao: string;
  icone: string;
  xpRecompensa: number;
  categoria: 'cards' | 'tempo' | 'streak' | 'nivel' | 'estudo';
  desbloqueada: boolean;
  progressoAtual?: number;
  progressoMeta?: number;
}

export interface TutorMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: number;
  sources?: string[];
  isWarning?: boolean;
}

export interface Question {
  id: string;
  tipo: 'multipla_escolha' | 'discursiva';
  enunciado: string;
  alternativas?: string[];
  respostaCorreta: string;
  explicacao: string;
  topico: string;
  fonte: string;
}

export interface TarefaEstudo {
  id?: string;
  disciplina: string;
  disciplinaNome?: string;
  disciplinaId?: string;
  topico: string;
  acao: string;
  tipo?: 'flashcards' | 'simulado' | 'leitura' | 'revisao';
  duracaoEstimada: string;
  prioridade: 'alta' | 'media' | 'normal';
  concluida?: boolean;
}

export interface DiaPlano {
  dia: string;
  dataCurta?: string;
  focoPrincipal?: string;
  tarefas: TarefaEstudo[];
}

export interface PlanoEstudoSemanal {
  titulo: string;
  resumo: string;
  estrategiaGeral?: string;
  metaSemanal?: string;
  totalHorasEstimadas?: string;
  semana: DiaPlano[];
  dicas: string[];
  updatedAt?: string;
}

export interface NotificacaoItem {
  id: string;
  tipo: 'prova' | 'revisao' | 'sistema';
  titulo: string;
  mensagem: string;
  lida: boolean;
  metadata?: {
    provaId?: string;
    disciplinaNome?: string;
    dataProva?: string;
    diasRestantes?: number;
    cardsCount?: number;
    url?: string;
  };
  createdAt: string;
}

export interface NotificationPreferences {
  notificarProvas: boolean;
  notificarRevisoes: boolean;
  diasAntesProva: number[]; // ex: [7, 3, 1]
  somHabilitado: boolean;
  fcmToken?: string | null;
  permissaoStatus?: NotificationPermission | 'unsupported';
  ultimaSincronizacao?: string;
}

export type EixoSiteCurso =
  | 'Universidades e Fundações'
  | 'Administração e Negócios'
  | 'Finanças e Mercado Financeiro'
  | 'Tecnologia, Dados e IA'
  | 'Governo e Serviço Público'
  | 'Sistema S e Formação Profissional'
  | 'Saúde'
  | 'Plataformas Internacionais'
  | 'Idiomas'
  | 'Plataformas Gerais'
  | 'Artes e Design'
  | 'Pré-vestibular e Ensino Médio';

export type NivelSiteCurso = 'A' | 'B' | 'C' | 'Sem nível';

export interface SiteCurso {
  id: string;
  nome: string;
  eixo: EixoSiteCurso;
  subeixo: string;
  nivel: NivelSiteCurso;
  url: string;
  observacao?: string;
}

export interface MeuCursoMatriculado {
  id: string;
  siteId?: string;
  titulo: string;
  plataforma: string;
  url?: string;
  cargaHoraria?: number;
  dataInicio?: string;
  dataConclusao?: string;
  status: 'em_andamento' | 'concluido' | 'pausado';
  progressoPorcentagem: number;
  anotacoes?: string;
}

export interface CertificadoItem {
  id: string;
  tituloCurso: string;
  instituicao: string;
  horasComplementares: number;
  dataEmissao: string;
  codigoAutenticacao?: string;
  urlCertificado?: string;
  statusAprovacao?: 'em_analise' | 'aprovado' | 'pendente';
  observacoes?: string;
  excluidoEm?: string;
  excluidoDe?: string;
}

export type StatusCurso = 'Planejado' | 'Em andamento' | 'Concluído' | 'Pausado' | 'Descartado';
export type PrioridadeCurso = 'Alta' | 'Média' | 'Baixa';

export interface CursoUsuario {
  id: string;
  curso: string;
  instituicao: string;
  eixo: string;
  status: StatusCurso;
  prioridade: PrioridadeCurso;
  gratuitoPago: 'Gratuito' | 'Pago';
  cargaHoraria: number; // horas
  progresso: number; // 0 a 100
  dataInicio?: string;
  previsaoTermino?: string;
  dataConclusao?: string;
  linkCurso?: string;
  motivoPausa?: string;
  retomarEm?: string;
  notaPessoal?: number; // 1 a 5
  noCurriculo?: boolean;
  noLinkedIn?: boolean;
  certificadoUrl?: string;
  certificadoNome?: string;
  criadoEm?: string;
  updatedAt?: string;
  excluidoEm?: string;
  excluidoDe?: string;
}

export interface ReferenciaAcademica {
  id: string;
  titulo: string;
  autores: string;
  ano?: string;
  tipo: 'Artigo' | 'Livro' | 'Tese/Dissertação' | 'Site' | 'Outro';
  revistaOuEvento?: string;
  url?: string;
  doi?: string;
  citacaoAbnt: string;
  statusLeitura: 'Para ler' | 'Lendo' | 'Lido' | 'Citado no trabalho';
  anotacoes?: string;
  tags?: string[];
  criadoEm?: string;
  updatedAt?: string;
  excluidoEm?: string;
  excluidoDe?: string;
}

export interface MontarBuscaResponse {
  tema: string;
  palavrasChavePt: string[];
  palavrasChaveEn: string[];
  sinonimos: string[];
  fraseGoogleAcademico: string;
  fraseCapes: string;
  basesRecomendadas: {
    nome: string;
    motivo: string;
    url?: string;
  }[];
  dicaEstrategia?: string;
}

// 7.1 Lixeira
export type TipoItemLixeira =
  | 'disciplina'
  | 'material'
  | 'flashcard'
  | 'curso'
  | 'certificado'
  | 'referencia';

export interface ItemLixeira {
  id: string;
  tipo: TipoItemLixeira;
  nome: string;
  excluidoDe: string;
  excluidoEm: string;
  disciplinaId?: string;
  dadosOriginais?: any;
}

// 7.3 Simulados
export interface QuestaoSimulado {
  id: string;
  tipo: 'multipla_escolha' | 'discursiva';
  enunciado: string;
  alternativas?: string[];
  respostaCorreta: string;
  explicacao: string;
  topico: string;
  paginaOrigem?: number | string;
  materialTitulo?: string;
  respostaAluno?: string;
  marcadaParaRevisar?: boolean;
  notaDiscursiva?: number; // 0 a 10
  feedbackDiscursiva?: string;
  acertou?: boolean;
}

export interface SimuladoRegistro {
  id: string;
  disciplinaId: string;
  disciplinaNome: string;
  data: string;
  quantidadeQuestoes: number;
  tempoLimiteMinutos?: number; // 0 = sem limite
  tempoGastoSegundos: number;
  nota: number; // 0 a 10
  acertos: number;
  total: number;
  questoes: QuestaoSimulado[];
  acertosPorTopico: Record<string, { acertos: number; total: number; porcentagem: number }>;
  criadoEm: string;
}

// 7.4 Diagnóstico Pedagógico
export interface DiagnosticoDesempenho {
  geradoEm: string;
  pontosAtencao: string[];
  padraoPercebido: string;
  planoAcao: string[];
}

// 7.6 Revisão Rápida para Provas
export interface RevisaoRapidaConteudo {
  provaId: string;
  provaTitulo: string;
  disciplinaNome: string;
  tempoMinutos: number;
  resumaoConceitos: {
    titulo: string;
    conteudo: string;
    topico: string;
    formulasEDefinicoes?: string[];
    paginaOrigem?: string | number;
  }[];
  pontosQueMaisCaem: {
    ponto: string;
    pegadinha: string;
    paginaOrigem: string | number;
    materialTitulo?: string;
  }[];
  questoesRelampago: {
    id: string;
    enunciado: string;
    alternativas: string[];
    respostaCorreta: string;
    explicacao: string;
    topico: string;
  }[];
  flashcardsIds?: string[];
}

