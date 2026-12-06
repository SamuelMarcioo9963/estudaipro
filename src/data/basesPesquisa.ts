export type SecaoPesquisa =
  | 'Bases de pesquisa'
  | 'Ferramentas de IA para pesquisa'
  | 'Gestão de referências';

export interface BasePesquisaItem {
  id: string;
  nome: string;
  secao: SecaoPesquisa;
  url: string;
  descricao: string;
  dica?: string;
}

export const SECOES_PESQUISA: SecaoPesquisa[] = [
  'Bases de pesquisa',
  'Ferramentas de IA para pesquisa',
  'Gestão de referências',
];

export const BASES_PESQUISA: BasePesquisaItem[] = [
  // 1. Bases de pesquisa
  {
    id: 'google-academico',
    nome: 'Google Acadêmico',
    secao: 'Bases de pesquisa',
    url: 'https://scholar.google.com.br/?hl=pt',
    descricao: 'Busca ampla em artigos, teses e livros de todas as áreas.',
    dica: 'Use "Citado por" para achar trabalhos mais recentes sobre o tema.',
  },
  {
    id: 'portal-periodicos-capes',
    nome: 'Portal de Periódicos CAPES',
    secao: 'Bases de pesquisa',
    url: 'https://www.periodicos.capes.gov.br/',
    descricao: 'Acesso a milhares de revistas científicas nacionais e internacionais.',
    dica: 'Entre pelo "Acesso CAFe" com o login da sua universidade para ler artigos pagos de graça.',
  },
  {
    id: 'scielo',
    nome: 'SciELO',
    secao: 'Bases de pesquisa',
    url: 'https://www.scielo.br/',
    descricao: 'Revistas científicas brasileiras e latino-americanas de acesso aberto.',
    dica: 'Ótima para referências em português.',
  },
  {
    id: 'bdtd',
    nome: 'BDTD',
    secao: 'Bases de pesquisa',
    url: 'https://bdtd.ibict.br/',
    descricao: 'Biblioteca Digital Brasileira de Teses e Dissertações.',
    dica: 'Teses mostram como estruturar um trabalho e trazem boas listas de referências.',
  },
  {
    id: 'abcd-usp',
    nome: 'ABCD USP',
    secao: 'Bases de pesquisa',
    url: 'https://www.abcd.usp.br/',
    descricao: 'Portal das bibliotecas da USP, com acervos e produção científica digital.',
  },
  {
    id: 'science-gov',
    nome: 'Science.gov',
    secao: 'Bases de pesquisa',
    url: 'https://www.science.gov/',
    descricao: 'Busca em pesquisas de agências científicas do governo dos EUA.',
    dica: 'Conteúdo em inglês.',
  },
  {
    id: 'academia-edu',
    nome: 'Academia.edu',
    secao: 'Bases de pesquisa',
    url: 'https://www.academia.edu/',
    descricao: 'Artigos compartilhados pelos próprios autores.',
    dica: 'Nem todo texto passou por revisão por pares: confira onde foi publicado.',
  },

  // 2. Ferramentas de IA para pesquisa
  {
    id: 'elicit',
    nome: 'Elicit',
    secao: 'Ferramentas de IA para pesquisa',
    url: 'https://elicit.com/',
    descricao: 'Encontra artigos e extrai dados para revisões de literatura.',
  },
  {
    id: 'researchrabbit',
    nome: 'ResearchRabbit',
    secao: 'Ferramentas de IA para pesquisa',
    url: 'https://www.researchrabbit.ai/',
    descricao: 'Mapeia a literatura a partir de um artigo e sugere trabalhos relacionados.',
  },
  {
    id: 'connected-papers',
    nome: 'Connected Papers',
    secao: 'Ferramentas de IA para pesquisa',
    url: 'https://www.connectedpapers.com/',
    descricao: 'Mostra em grafo os artigos ligados a um trabalho de referência.',
  },
  {
    id: 'readcube',
    nome: 'ReadCube',
    secao: 'Ferramentas de IA para pesquisa',
    url: 'https://www.readcube.com/',
    descricao: 'Organiza PDFs de artigos e referências, com assistente de IA.',
  },

  // 3. Gestão de referências
  {
    id: 'zotero',
    nome: 'Zotero',
    secao: 'Gestão de referências',
    url: 'https://www.zotero.org/',
    descricao: 'Gerenciador de referências gratuito que formata citações em ABNT.',
    dica: 'Instale a extensão no navegador para salvar artigos com um clique.',
  },
  {
    id: 'plataforma-sucupira',
    nome: 'Plataforma Sucupira',
    secao: 'Gestão de referências',
    url: 'https://sucupira.capes.gov.br/',
    descricao: 'Consulta a classificação Qualis das revistas científicas.',
    dica: 'Use para avaliar a qualidade da revista de um artigo.',
  },
  {
    id: 'curriculo-lattes',
    nome: 'Currículo Lattes',
    secao: 'Gestão de referências',
    url: 'https://lattes.cnpq.br/',
    descricao: 'Currículos de pesquisadores brasileiros.',
    dica: 'Útil para encontrar orientadores e especialistas no seu tema.',
  },
];
