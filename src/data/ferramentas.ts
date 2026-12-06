export const CATEGORIAS_FERRAMENTAS = [
  'Assistentes de IA',
  'Busca com fontes',
  'Pesquisa científica',
  'Estudo com seus materiais',
  'Escrita e PDFs',
  'Apresentações e design',
  'Áudio, vídeo e transcrição',
  'Organização',
  'Programação e apps',
  'Comparar IAs',
  'Materiais gratuitos',
] as const;

export type CategoriaFerramenta = (typeof CATEGORIAS_FERRAMENTAS)[number];

export interface FerramentaIA {
  nome: string;
  categoria: CategoriaFerramenta;
  url: string;
  uso: string; // uso acadêmico
  cuidado?: string; // opcional
}

export const FERRAMENTAS_IA: FerramentaIA[] = [
  // 4.2 Ferramentas 1 a 12
  {
    nome: 'ChatGPT',
    categoria: 'Assistentes de IA',
    url: 'https://chatgpt.com/',
    uso: 'Tirar dúvidas, pedir explicações em níveis diferentes e revisar a clareza de textos.',
    cuidado: 'Pode inventar fontes.',
  },
  {
    nome: 'Gemini',
    categoria: 'Assistentes de IA',
    url: 'https://gemini.google.com/',
    uso: 'Explicações, análise de imagens e PDFs, integração com Google Docs e Drive.',
  },
  {
    nome: 'Claude',
    categoria: 'Assistentes de IA',
    url: 'https://claude.ai/',
    uso: 'Ler documentos longos, explicar conteúdos complexos e revisar argumentação de textos.',
  },
  {
    nome: 'DeepSeek',
    categoria: 'Assistentes de IA',
    url: 'https://chat.deepseek.com/',
    uso: 'Raciocínio passo a passo em matemática, lógica e programação.',
    cuidado: 'Evite enviar dados pessoais ou sensíveis.',
  },
  {
    nome: 'Le Chat (Mistral)',
    categoria: 'Assistentes de IA',
    url: 'https://chat.mistral.ai/',
    uso: 'Assistente europeu para dúvidas gerais, resumos e textos.',
  },
  {
    nome: 'Grok',
    categoria: 'Assistentes de IA',
    url: 'https://grok.com/',
    uso: 'Dúvidas gerais e acompanhamento de assuntos atuais.',
  },
  {
    nome: 'Z.ai (GLM)',
    categoria: 'Assistentes de IA',
    url: 'https://chat.z.ai/',
    uso: 'Assistente gratuito para dúvidas, textos e código.',
  },
  {
    nome: 'Poe',
    categoria: 'Assistentes de IA',
    url: 'https://poe.com/',
    uso: 'Testar vários modelos de IA em um só lugar e comparar respostas.',
  },
  {
    nome: 'GlobalGPT',
    categoria: 'Assistentes de IA',
    url: 'https://www.glbgpt.com/',
    uso: 'Acesso a vários modelos de IA em uma única assinatura.',
  },
  {
    nome: 'Merlin',
    categoria: 'Assistentes de IA',
    url: 'https://www.getmerlin.in/pt/chat',
    uso: 'Extensão que resume páginas, vídeos do YouTube e PDFs enquanto você navega.',
  },
  {
    nome: 'Pi',
    categoria: 'Assistentes de IA',
    url: 'https://pi.ai/',
    uso: 'Conversa acolhedora para organizar ideias e desabafar sobre a rotina de estudos.',
    cuidado: 'Não substitui apoio psicológico profissional.',
  },
  {
    nome: 'Perplexity',
    categoria: 'Busca com fontes',
    url: 'https://www.perplexity.ai/',
    uso: 'Pesquisar um tema com respostas que mostram as fontes de cada informação.',
  },

  // 4.3 Ferramentas 13 a 24
  {
    nome: 'Scira',
    categoria: 'Busca com fontes',
    url: 'https://scira.ai/',
    uso: 'Buscador de IA aberto que resume resultados da web com links.',
  },
  {
    nome: 'Komo',
    categoria: 'Busca com fontes',
    url: 'https://komo.ai/',
    uso: 'Buscador com IA para explorar um assunto rapidamente.',
  },
  {
    nome: 'iAsk',
    categoria: 'Busca com fontes',
    url: 'https://iask.ai/',
    uso: 'Perguntas objetivas com respostas resumidas e referências.',
  },
  {
    nome: 'Genspark',
    categoria: 'Busca com fontes',
    url: 'https://www.genspark.ai/',
    uso: 'Pesquisas que viram páginas-resumo sobre um tema.',
  },
  {
    nome: 'Manus',
    categoria: 'Busca com fontes',
    url: 'https://manus.im/',
    uso: 'Agente que executa pesquisas longas e entrega relatórios.',
    cuidado: 'Revise o relatório: pode conter erros.',
  },
  {
    nome: 'Elicit',
    categoria: 'Pesquisa científica',
    url: 'https://elicit.com/',
    uso: 'Encontrar artigos científicos e extrair dados para revisões de literatura.',
  },
  {
    nome: 'Scite',
    categoria: 'Pesquisa científica',
    url: 'https://scite.ai/',
    uso: 'Ver se um artigo foi apoiado ou contestado por pesquisas posteriores.',
  },
  {
    nome: 'SciSpace',
    categoria: 'Pesquisa científica',
    url: 'https://scispace.com/',
    uso: 'Ler artigos com explicações de trechos, fórmulas e tabelas.',
  },
  {
    nome: 'ResearchRabbit',
    categoria: 'Pesquisa científica',
    url: 'https://www.researchrabbit.ai/',
    uso: 'Mapear a literatura a partir de um artigo e descobrir trabalhos relacionados.',
  },
  {
    nome: 'Connected Papers',
    categoria: 'Pesquisa científica',
    url: 'https://www.connectedpapers.com/',
    uso: 'Visualizar em grafo os artigos ligados a um trabalho de referência.',
  },
  {
    nome: 'ReadCube',
    categoria: 'Pesquisa científica',
    url: 'https://www.readcube.com/',
    uso: 'Organizar referências e PDFs de artigos, com assistente de IA.',
  },
  {
    nome: 'ScholarAI',
    categoria: 'Pesquisa científica',
    url: 'https://scholarai.io/',
    uso: 'Buscar e analisar artigos revisados por pares.',
  },

  // 4.4 Ferramentas 25 a 36
  {
    nome: 'Anara',
    categoria: 'Pesquisa científica',
    url: 'https://anara.com/',
    uso: 'Conversar com PDFs e artigos com respostas ligadas ao trecho de origem.',
  },
  {
    nome: 'Iris.ai',
    categoria: 'Pesquisa científica',
    url: 'https://iris.ai/',
    uso: 'Explorar e filtrar grandes volumes de literatura científica.',
  },
  {
    nome: 'GraphPad',
    categoria: 'Pesquisa científica',
    url: 'https://www.graphpad.com/',
    uso: 'Estatística e gráficos para trabalhos de ciências biológicas e da saúde.',
    cuidado: 'Software pago; verifique se a universidade tem licença.',
  },
  {
    nome: 'NotebookLM',
    categoria: 'Estudo com seus materiais',
    url: 'https://notebooklm.google.com/',
    uso: 'Subir PDFs e anotações e gerar resumos, perguntas e resumos em áudio.',
  },
  {
    nome: 'Cramberry',
    categoria: 'Estudo com seus materiais',
    url: 'https://www.cramberry.study/',
    uso: 'Transformar anotações em flashcards e quizzes.',
  },
  {
    nome: 'NoteGPT',
    categoria: 'Estudo com seus materiais',
    url: 'https://notegpt.io/',
    uso: 'Resumir vídeos do YouTube, aulas gravadas e PDFs.',
  },
  {
    nome: 'Mapify',
    categoria: 'Estudo com seus materiais',
    url: 'https://mapify.so/pt',
    uso: 'Gerar mapas mentais a partir de PDFs, vídeos e textos.',
  },
  {
    nome: 'StudyX',
    categoria: 'Estudo com seus materiais',
    url: 'https://studyx.ai/pt',
    uso: 'Ver resoluções explicadas de exercícios.',
    cuidado: 'Use para entender a resolução, não para copiar respostas de avaliações.',
  },
  {
    nome: 'Jenni AI',
    categoria: 'Escrita e PDFs',
    url: 'https://jenni.ai/',
    uso: 'Apoio na escrita acadêmica com sugestões e gestão de citações.',
    cuidado: 'Não entregue texto gerado como seu.',
  },
  {
    nome: 'UPDF',
    categoria: 'Escrita e PDFs',
    url: 'https://updf.com/br/',
    uso: 'Editar, resumir e traduzir PDFs com IA.',
  },
  {
    nome: 'Gamma',
    categoria: 'Apresentações e design',
    url: 'https://gamma.app/',
    uso: 'Criar apresentações e documentos visuais a partir de um texto.',
    cuidado: 'Revise o conteúdo gerado.',
  },
  {
    nome: 'Napkin',
    categoria: 'Apresentações e design',
    url: 'https://www.napkin.ai/',
    uso: 'Transformar textos em diagramas e infográficos para slides.',
  },

  // 4.5 Ferramentas 37 a 48
  {
    nome: 'Excalidraw',
    categoria: 'Apresentações e design',
    url: 'https://excalidraw.com/',
    uso: 'Quadro branco para esquemas, fluxogramas e estudo em grupo.',
  },
  {
    nome: 'Adobe Express',
    categoria: 'Apresentações e design',
    url: 'https://www.adobe.com/express/',
    uso: 'Criar pôsteres, banners e artes com IA.',
  },
  {
    nome: 'Figma',
    categoria: 'Apresentações e design',
    url: 'https://www.figma.com/',
    uso: 'Design de interfaces e protótipos, com recursos de IA.',
  },
  {
    nome: 'Penpot',
    categoria: 'Apresentações e design',
    url: 'https://penpot.app/',
    uso: 'Alternativa gratuita e aberta ao Figma.',
  },
  {
    nome: 'Spline',
    categoria: 'Apresentações e design',
    url: 'https://spline.design/',
    uso: 'Modelagem e animação 3D no navegador.',
  },
  {
    nome: 'Ideogram',
    categoria: 'Apresentações e design',
    url: 'https://ideogram.ai/',
    uso: 'Gerar imagens com texto legível para capas e cartazes.',
    cuidado: 'Verifique os direitos de uso das imagens.',
  },
  {
    nome: 'Whisk (Google Labs)',
    categoria: 'Apresentações e design',
    url: 'https://labs.google/fx/pt/tools/whisk',
    uso: 'Gerar e combinar imagens a partir de referências.',
    cuidado: 'Verifique os direitos de uso das imagens.',
  },
  {
    nome: 'Magnific',
    categoria: 'Apresentações e design',
    url: 'https://www.magnific.com/',
    uso: 'Melhorar a resolução e os detalhes de imagens.',
  },
  {
    nome: 'Notta',
    categoria: 'Áudio, vídeo e transcrição',
    url: 'https://www.notta.ai/',
    uso: 'Transcrever aulas e reuniões e gerar resumos.',
    cuidado: 'Peça autorização ao professor antes de gravar aulas.',
  },
  {
    nome: 'ElevenLabs',
    categoria: 'Áudio, vídeo e transcrição',
    url: 'https://elevenlabs.io/pt',
    uso: 'Ouvir textos em voz natural e narrar apresentações.',
    cuidado: 'Não clone a voz de outras pessoas sem autorização.',
  },
  {
    nome: 'HeyGen',
    categoria: 'Áudio, vídeo e transcrição',
    url: 'https://www.heygen.com/',
    uso: 'Criar vídeos com apresentador virtual para trabalhos.',
    cuidado: 'Informe que o vídeo usa IA.',
  },
  {
    nome: 'Hailuo',
    categoria: 'Áudio, vídeo e transcrição',
    url: 'https://hailuoai.video/pt',
    uso: 'Gerar vídeos curtos a partir de texto ou imagem.',
  },

  // 4.6 Ferramentas 49 a 60
  {
    nome: 'Suno',
    categoria: 'Áudio, vídeo e transcrição',
    url: 'https://suno.com/',
    uso: 'Criar músicas, inclusive para memorizar conteúdos.',
  },
  {
    nome: 'Motion',
    categoria: 'Organização',
    url: 'https://www.usemotion.com/',
    uso: 'Agenda que encaixa tarefas e estudos automaticamente.',
  },
  {
    nome: 'ClickUp',
    categoria: 'Organização',
    url: 'https://clickup.com/teams/education',
    uso: 'Organizar trabalhos em grupo, tarefas e prazos.',
  },
  {
    nome: 'Coda',
    categoria: 'Organização',
    url: 'https://coda.io/',
    uso: 'Documentos com tabelas e automações para projetos.',
  },
  {
    nome: 'Airtable',
    categoria: 'Organização',
    url: 'https://www.airtable.com/',
    uso: 'Bancos de dados simples para pesquisas e coleta de dados.',
  },
  {
    nome: 'Cursor',
    categoria: 'Programação e apps',
    url: 'https://cursor.com/',
    uso: 'Editor de código com IA para projetos de programação.',
    cuidado: 'Entenda o código antes de entregar.',
  },
  {
    nome: 'Replit',
    categoria: 'Programação e apps',
    url: 'https://replit.com/',
    uso: 'Programar e publicar apps no navegador com ajuda de IA.',
    cuidado: 'Entenda o código antes de entregar.',
  },
  {
    nome: 'Kiro',
    categoria: 'Programação e apps',
    url: 'https://kiro.dev/',
    uso: 'Ambiente de desenvolvimento com agentes de IA guiados por especificações.',
    cuidado: 'Entenda o código antes de entregar.',
  },
  {
    nome: 'Blackbox AI',
    categoria: 'Programação e apps',
    url: 'https://www.blackbox.ai/',
    uso: 'Assistente de programação para gerar e explicar código.',
    cuidado: 'Entenda o código antes de entregar.',
  },
  {
    nome: 'Base44',
    categoria: 'Programação e apps',
    url: 'https://base44.com/',
    uso: 'Criar apps completos descrevendo o que você quer.',
  },
  {
    nome: 'Emergent',
    categoria: 'Programação e apps',
    url: 'https://emergent.sh//',
    uso: 'Criar apps a partir de descrições em linguagem natural.',
  },
  {
    nome: 'Google AI Studio',
    categoria: 'Programação e apps',
    url: 'https://aistudio.google.com/',
    uso: 'Testar modelos Gemini e criar apps com IA.',
  },

  // 4.7 Ferramentas 61 a 69
  {
    nome: 'Opal (Google)',
    categoria: 'Programação e apps',
    url: 'https://opal.google/',
    uso: 'Montar mini-apps de IA sem programar.',
  },
  {
    nome: 'GitHub',
    categoria: 'Programação e apps',
    url: 'https://github.com/',
    uso: 'Guardar e compartilhar código; tem benefícios gratuitos para estudantes.',
  },
  {
    nome: 'Hugging Face',
    categoria: 'Programação e apps',
    url: 'https://huggingface.co/',
    uso: 'Explorar modelos e bases de dados de IA abertos.',
  },
  {
    nome: 'Ollama',
    categoria: 'Programação e apps',
    url: 'https://ollama.com/',
    uso: 'Rodar modelos de IA no próprio computador, sem internet.',
  },
  {
    nome: 'OpenRouter',
    categoria: 'Programação e apps',
    url: 'https://openrouter.ai/',
    uso: 'Acessar muitos modelos de IA por uma única API.',
  },
  {
    nome: 'Artificial Analysis',
    categoria: 'Comparar IAs',
    url: 'https://artificialanalysis.ai/pt',
    uso: 'Comparar modelos de IA por qualidade, velocidade e preço.',
  },
  {
    nome: 'LMArena',
    categoria: 'Comparar IAs',
    url: 'https://arena.ai/',
    uso: 'Comparar respostas de dois modelos lado a lado.',
  },
  {
    nome: 'OpenStax',
    categoria: 'Materiais gratuitos',
    url: 'https://openstax.org/',
    uso: 'Livros didáticos universitários gratuitos e revisados por pares.',
  },
  {
    nome: 'Google Arts & Culture',
    categoria: 'Materiais gratuitos',
    url: 'https://artsandculture.google.com/',
    uso: 'Acervos de museus e história da arte para pesquisa.',
  },
];
