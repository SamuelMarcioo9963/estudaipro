export interface TrilhaCarreira {
  id: string;
  nome: string;
  plataformas: string[];
  competencias: string[];
}

export const TRILHAS_CARREIRA: TrilhaCarreira[] = [
  {
    id: 'mercado_financeiro',
    nome: 'Mercado Financeiro e Bancário',
    plataformas: ['ANBIMA Edu', 'B3 Educação', 'Sicredi Cursos', 'FGV', 'Fundação Bradesco (Escola Virtual)'],
    competencias: [
      'produtos de investimento',
      'matemática financeira',
      'renda fixa',
      'fundos',
      'previdência',
      'ética',
      'suitability',
      'atendimento ao cliente',
    ],
  },
  {
    id: 'dados_bi',
    nome: 'Dados e Business Intelligence',
    plataformas: ['Microsoft Learn', 'Fundação Bradesco (Escola Virtual)', 'DataCamp', 'Alura', 'Coursera'],
    competencias: [
      'Excel',
      'Power Query',
      'Power BI',
      'SQL',
      'dashboards',
      'indicadores',
      'análise de dados',
    ],
  },
  {
    id: 'inteligencia_artificial',
    nome: 'Inteligência Artificial',
    plataformas: ['Microsoft Learn', 'Google Skillshop', 'Santander Open Academy', 'PUCRS Online', 'DataCamp', 'Alura'],
    competencias: [
      'IA generativa',
      'engenharia de prompts',
      'automação',
      'análise de dados com IA',
      'IA aplicada aos negócios',
      'IA responsável',
    ],
  },
  {
    id: 'administracao_saude',
    nome: 'Administração em Saúde',
    plataformas: ['Faculdade Unimed', 'Ensino Einstein', 'UNA-SUS', 'Sindhoesg', 'FAAL'],
    competencias: [
      'saúde suplementar',
      'faturamento hospitalar',
      'auditoria',
      'contas médicas',
      'TISS',
      'glosas',
      'gestão de serviços de saúde',
    ],
  },
  {
    id: 'administracao_publica',
    nome: 'Administração Pública',
    plataformas: ['ENAP', 'Escola Virtual Gov', 'Senado Federal (ILB)', 'Câmara dos Deputados', 'FGV'],
    competencias: [
      'administração pública',
      'licitações',
      'gestão de contratos',
      'políticas públicas',
      'ética pública',
      'planejamento',
      'gestão de projetos',
    ],
  },
];
