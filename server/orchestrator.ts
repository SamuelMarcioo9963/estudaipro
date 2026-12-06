import { GoogleGenAI } from '@google/genai';

// Initialize the Google GenAI client (uses GEMINI_API_KEY env var)
const ai = new GoogleGenAI();

export type AgentType = 'leitor' | 'tutor' | 'treino_questoes' | 'treino_flashcards' | 'organizador';

export interface LeitorRequest {
  titulo: string;
  disciplinaNome: string;
  tipo: 'pdf' | 'slides' | 'texto';
  texto?: string;
  pdfBase64?: string;
}

export interface TutorRequest {
  disciplinaNome: string;
  professor?: string;
  materiaisContexto: {
    titulo: string;
    resumo: string[];
    conceitos: { conceito: string; explicacao: string; fonte: string }[];
    textoExtraido?: string;
  }[];
  historico: { sender: 'user' | 'assistant'; text: string }[];
  mensagem: string;
  modoAprofundado?: boolean; // If true, orchestrator routes to Pro model for deep difficult explanation
}

export interface TreinoQuestoesRequest {
  disciplinaNome: string;
  materiaisContexto: {
    titulo: string;
    resumo: string[];
    conceitos: { conceito: string; explicacao: string; fonte: string }[];
    textoExtraido?: string;
  }[];
  quantidade?: number;
  topicoEspecifico?: string;
}

export interface TreinoFlashcardsRequest {
  disciplinaNome: string;
  materiaisContexto: {
    titulo: string;
    resumo: string[];
    glossario: { termo: string; definicao: string; fonte: string }[];
    conceitos: { conceito: string; explicacao: string; fonte: string }[];
  }[];
  quantidade?: number;
}

export interface OrganizadorRequest {
  aluno?: {
    nome?: string;
    curso?: string;
    semestre?: string;
  };
  disciplinas: {
    id?: string;
    nome: string;
    professor?: string;
    cor?: string;
    provas: { titulo: string; data: string; topicos?: string[] }[];
    cardsPendentesCount: number;
    materiaisCount: number;
  }[];
  historicoFlashcards?: {
    totalCards: number;
    cardsPendentesHoje: number;
    taxaRetencaoMedia?: number;
    cardsCriticos?: {
      topico: string;
      facilidade: number;
      repeticoes: number;
      proximaRevisao: string;
    }[];
  };
  topicosComErro: string[];
  topicosDominados?: string[];
  diasDisponiveis?: number;
}

// Model routing helper
function selectModel(agent: AgentType, deepExplanation = false): string {
  if (agent === 'tutor' && deepExplanation) {
    // Gemini Pro for deep complex reasoning / difficult explanations
    return 'gemini-3.1-pro-preview';
  }
  // Lightweight, fast, high-quality Gemini 3.8 Flash for summaries, socratic tutor, questions, cards, planning
  return 'gemini-3.8-flash';
}

// 1. LEITOR DE MATERIAL
export async function executarLeitor(req: LeitorRequest) {
  const model = selectModel('leitor');

  const systemInstruction = `Você é o "Leitor de Material" do Estuda.ai, assistente pedagógico para universitários brasileiros.
Sua missão é processar o material enviado da disciplina "${req.disciplinaNome}".

DIRETRIZES FUNDAMENTAIS:
1. Extraia o texto legível de CADA página identificando o número da página ("pagina": número inteiro iniciando em 1, "texto": string com o texto daquela página).
2. Se o PDF NÃO tiver texto legível (ex: é digitalizado/escaneado como imagem pura sem OCR selecionável, ou ilegível), defina:
   "status": "Erro",
   "temTextoLegivel": false,
   "mensagemErro": "Não conseguimos ler o texto deste PDF. Ele parece ser digitalizado. Tente uma versão com texto selecionável."
3. Se tiver texto legível, defina "status": "Pronto" e "temTextoLegivel": true.
4. Gere um RESUMO em tópicos (bullet points). CADA ponto do resumo DEVE OBRIGATORIAMENTE indicar a página de origem (ex: "[p. 1] Definição de...", "[p. 3] Relação entre...").
5. Monte um GLOSSÁRIO com os termos técnicos essenciais, sua definição clara e a fonte com a página (ex: "[p. 2]").
6. Monte os CONCEITOS PRINCIPAIS com explicação clara e a fonte citada com a página.
7. Monte um MAPA MENTAL estruturado do conteúdo em formato de árvore hierárquica:
   "mapaMental": {
     "temaCentral": string (tema principal do material),
     "topicos": [
       {
         "titulo": string,
         "pagina": number,
         "subtopicos": [
           { "titulo": string, "pagina": number, "detalhe": string }
         ]
       }
     ]
   }
8. Gere EXATAMENTE 10 FLASHCARDS de alta retenção para revisão espaçada (SM-2):
   "flashcards": [
     {
       "pergunta": string,
       "resposta": string,
       "topico": string,
       "pagina": number
     }
   ]

Retorne ESTRITAMENTE em formato JSON:
{
  "status": "Pronto" | "Erro",
  "temTextoLegivel": boolean,
  "mensagemErro": string,
  "paginas": [
    { "pagina": number, "texto": string }
  ],
  "resumo": [string],
  "glossario": [
    { "termo": string, "definicao": string, "fonte": string }
  ],
  "conceitosPrincipais": [
    { "conceito": string, "explicacao": string, "fonte": string }
  ],
  "mapaMental": {
    "temaCentral": string,
    "topicos": [
      {
        "titulo": string,
        "pagina": number,
        "subtopicos": [
          { "titulo": string, "pagina": number, "detalhe": string }
        ]
      }
    ]
  },
  "flashcards": [
    {
      "pergunta": string,
      "resposta": string,
      "topico": string,
      "pagina": number
    }
  ]
}`;

  const promptText = `Por favor, processe este material intitulado "${req.titulo}" da disciplina "${req.disciplinaNome}".
${req.texto ? `\n\nCONTEÚDO DO TEXTO:\n${req.texto.slice(0, 70000)}` : ''}`;

  const contents: any[] = [];
  if (req.pdfBase64) {
    contents.push({
      inlineData: {
        mimeType: 'application/pdf',
        data: req.pdfBase64,
      },
    });
  }
  contents.push({ text: promptText });

  try {
    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
      },
    });

    const raw = response.text || '{}';
    const parsed = JSON.parse(raw);

    // Validação de texto legível
    if (parsed.temTextoLegivel === false || parsed.status === 'Erro') {
      return {
        status: 'Erro',
        temTextoLegivel: false,
        mensagemErro: parsed.mensagemErro || 'Não conseguimos ler o texto deste PDF. Ele parece ser digitalizado. Tente uma versão com texto selecionável.',
        paginas: [],
        resumo: [],
        glossario: [],
        conceitosPrincipais: [],
        conceitos: [],
        mapaMental: { temaCentral: req.titulo, topicos: [] },
        flashcards: [],
      };
    }

    return {
      status: 'Pronto',
      temTextoLegivel: true,
      paginas: parsed.paginas || [],
      resumo: parsed.resumo || [],
      glossario: parsed.glossario || [],
      conceitosPrincipais: parsed.conceitosPrincipais || parsed.conceitos || [],
      conceitos: parsed.conceitosPrincipais || parsed.conceitos || [],
      mapaMental: parsed.mapaMental || { temaCentral: req.titulo, topicos: [] },
      flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : [],
      textoExtraido: (parsed.paginas || []).map((p: any) => `[p. ${p.pagina}]\n${p.texto}`).join('\n\n') || req.texto || '',
    };
  } catch (error) {
    console.error('Erro no Leitor de Material:', error);
    throw error;
  }
}

// 2. TUTOR DA DISCIPLINA (Orquestrador com busca em páginas e regras estritas)
export async function executarTutor(req: TutorRequest) {
  const preferPro = !!req.modoAprofundado;
  let model = selectModel('tutor', preferPro);

  // Busca de trechos mais relevantes nas páginas dos materiais
  const queryWords = req.mensagem.toLowerCase().split(/\s+/).filter(w => w.length > 3);

  const trechosRelevantes: string[] = [];

  for (const m of req.materiaisContexto) {
    const paginas = (m as any).paginas as { pagina: number; texto: string }[] | undefined;
    if (paginas && paginas.length > 0) {
      // Pontua cada página pela relevância com a pergunta
      const pontuadas = paginas.map(p => {
        const textoMin = p.texto.toLowerCase();
        let matches = 0;
        for (const w of queryWords) {
          if (textoMin.includes(w)) matches++;
        }
        return { ...p, matches };
      });

      // Ordena pelas mais relevantes
      pontuadas.sort((a, b) => b.matches - a.matches);
      const topPaginas = pontuadas.slice(0, 4);

      for (const p of topPaginas) {
        if (p.texto && p.texto.trim()) {
          trechosRelevantes.push(`[${m.titulo}, p. ${p.pagina}]\n${p.texto.slice(0, 1800)}`);
        }
      }
    } else {
      // Se não tiver páginas explícitas, usa resumo e conceitos
      const resumoText = (m.resumo || []).map(r => `• ${r}`).join('\n');
      const conceitosText = (m.conceitos || []).map(c => `• ${c.conceito}: ${c.explicacao} (Fonte: ${c.fonte})`).join('\n');
      const trecho = m.textoExtraido ? `\nTrechos: ${m.textoExtraido.slice(0, 2000)}` : '';
      trechosRelevantes.push(`[${m.titulo}]\nRESUMO:\n${resumoText}\nCONCEITOS:\n${conceitosText}${trecho}`);
    }
  }

  const contextText = trechosRelevantes.length > 0
    ? trechosRelevantes.join('\n\n-------------------\n\n')
    : 'Nenhum material cadastrado ou disponível para esta disciplina.';

  const systemInstruction = `Você é o Tutor de Disciplina do Estuda.ai, assistente pedagógico para universitários brasileiros.
Você está atendendo o estudante na disciplina "${req.disciplinaNome}"${req.professor ? ` (Prof. ${req.professor})` : ''}.

REGRAS DE SISTEMA OBRIGATÓRIAS (SIGA ESTRITAMENTE):
1. Responda SOMENTE com base nos trechos dos materiais enviados. Cite a fonte no formato [Título do material, p. X].
2. Se a resposta não estiver no material, diga claramente: "Não encontrei isso nos seus materiais." e sugira o que o aluno pode procurar. Nunca invente.
3. Método socrático: quando o aluno pedir a resolução de um exercício, guie com perguntas e dicas passo a passo, sem dar a resposta final logo de início. Só confirme a resposta quando o aluno chegar nela ou pedir explicitamente depois de tentar.
4. Se o aluno pedir para escrever um trabalho, redação ou resposta de avaliação, explique com gentileza que pode ajudar a estruturar, revisar e entender, mas não escrever por ele.
5. Linguagem clara, em português, adaptada ao nível do aluno.

TRECHOS DOS MATERIAIS DA DISCIPLINA:
${contextText}`;

  // Conversational turns
  const contents: any[] = [];
  if (req.historico && req.historico.length > 0) {
    for (const msg of req.historico.slice(-8)) {
      contents.push({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }],
      });
    }
  }
  contents.push({
    role: 'user',
    parts: [{ text: req.mensagem }],
  });

  try {
    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        temperature: 0.3,
      },
    });

    return {
      text: response.text || 'Desculpe, não consegui formular uma resposta no momento.',
      modeloUsado: model,
    };
  } catch (error) {
    if (model !== 'gemini-3.8-flash') {
      console.warn('Fallback do Gemini Pro para Gemini Flash:', error);
      const fallbackResponse = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents,
        config: {
          systemInstruction,
          temperature: 0.3,
        },
      });
      return {
        text: fallbackResponse.text || '',
        modeloUsado: 'gemini-3.8-flash (fallback)',
      };
    }
    throw error;
  }
}

// 3. TREINO: 5 QUESTÕES DE MÚLTIPLA ESCOLHA BASEADAS NO MATERIAL ESCOLHIDO
export async function gerarQuestoesTreino(req: TreinoQuestoesRequest) {
  const model = selectModel('treino_questoes');

  // Constrói contexto a partir do material
  const mat = req.materiaisContexto[0];
  const matTitulo = mat?.titulo || 'Material da Disciplina';
  let contextText = '';

  const paginas = (mat as any)?.paginas as { pagina: number; texto: string }[] | undefined;
  if (paginas && paginas.length > 0) {
    contextText = paginas.slice(0, 10).map(p => `[${matTitulo}, p. ${p.pagina}]:\n${p.texto.slice(0, 1200)}`).join('\n\n');
  } else {
    const resumoText = (mat?.resumo || []).map(r => `• ${r}`).join('\n');
    const conceitosText = (mat?.conceitos || []).map(c => `• ${c.conceito}: ${c.explicacao} (Fonte: ${c.fonte})`).join('\n');
    contextText = `[${matTitulo}]\nRESUMO:\n${resumoText}\nCONCEITOS:\n${conceitosText}`;
  }

  const systemInstruction = `Você é o agente "Treino para Prova" do Estuda.ai.
Sua missão é gerar exatamente 5 questões de múltipla escolha baseadas EXCLUSIVAMENTE no material fornecido ("${matTitulo}") da matéria "${req.disciplinaNome}".

REGRAS OBRIGATÓRIAS:
1. Gere exatamente 5 questões de múltipla escolha.
2. Cada questão DEVE ter exatamente 4 alternativas: "A) ...", "B) ...", "C) ...", "D) ...".
3. Forneça o gabarito (letra e texto correto), explicação curta e didática, o tópico específico e a página de origem (ex: "[p. 2]" ou "[${matTitulo}, p. 2]").
4. Responda ESTRITAMENTE em formato JSON válido:
{
  "questoes": [
    {
      "id": string,
      "tipo": "multipla_escolha",
      "enunciado": string,
      "alternativas": [string, string, string, string],
      "respostaCorreta": string,
      "explicacao": string,
      "topico": string,
      "fonte": string
    }
  ]
}

MATERIAL BASE:
${contextText}`;

  const response = await ai.models.generateContent({
    model,
    contents: [{ text: `Gere 5 questões de múltipla escolha baseadas neste material para eu treinar.` }],
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      temperature: 0.3,
    },
  });

  const raw = response.text || '{"questoes": []}';
  const parsed = JSON.parse(raw);

  // Validação estrita antes de mostrar
  if (!parsed.questoes || !Array.isArray(parsed.questoes)) {
    throw new Error('Formato inválido retornado pelo gerador de questões.');
  }

  const validadas = parsed.questoes.map((q: any, idx: number) => {
    let alternativas = Array.isArray(q.alternativas) ? q.alternativas : [];
    if (alternativas.length !== 4) {
      alternativas = [
        q.alternativas?.[0] || 'A) Alternativa 1',
        q.alternativas?.[1] || 'B) Alternativa 2',
        q.alternativas?.[2] || 'C) Alternativa 3',
        q.alternativas?.[3] || 'D) Alternativa 4',
      ];
    }
    return {
      id: q.id || `q-${idx + 1}-${Date.now()}`,
      tipo: 'multipla_escolha' as const,
      enunciado: q.enunciado || `Questão ${idx + 1}`,
      alternativas,
      respostaCorreta: q.respostaCorreta || alternativas[0],
      explicacao: q.explicacao || 'Explicação baseada no material estudado.',
      topico: q.topico || 'Geral',
      fonte: q.fonte || `[${matTitulo}, p. 1]`,
    };
  });

  return { questoes: validadas.slice(0, 5) };
}

export async function gerarFlashcardsTreino(req: TreinoFlashcardsRequest) {
  const model = selectModel('treino_flashcards');
  const qtd = req.quantidade || 6;

  const contextText = req.materiaisContexto.map((m, idx) => {
    const glossarioText = (m.glossario || []).map(g => `• ${g.termo}: ${g.definicao} [${g.fonte}]`).join('\n');
    const conceitosText = (m.conceitos || []).map(c => `• ${c.conceito}: ${c.explicacao} [${c.fonte}]`).join('\n');
    return `[MATERIAL ${idx + 1}: ${m.titulo}]\nGLOSSÁRIO:\n${glossarioText}\nCONCEITOS:\n${conceitosText}`;
  }).join('\n\n');

  const systemInstruction = `Você é o gerador de Flashcards do Estuda.ai, otimizado para repetição espaçada (algoritmo SM-2).
Crie ${qtd} flashcards focados e objetivos baseados nos conceitos e glossário da disciplina "${req.disciplinaNome}".

REGRAS:
1. Pergunta clara e direta no anverso (frente).
2. Resposta precisa e concisa no verso (fundo), sem rodeios desnecessários.
3. Especifique o tópico e a fonte exata.
4. Responda em JSON:
{
  "flashcards": [
    {
      "pergunta": string,
      "resposta": string,
      "topico": string,
      "origem": string
    }
  ]
}

MATERIAIS:
${contextText}`;

  const response = await ai.models.generateContent({
    model,
    contents: [{ text: `Gere ${qtd} flashcards pedagógicos para estudo.` }],
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
    },
  });

  return JSON.parse(response.text || '{"flashcards": []}');
}

// 4. ORGANIZADOR SEMANAL DE ESTUDOS
export async function executarOrganizador(req: OrganizadorRequest) {
  const model = selectModel('organizador');

  // Format student disciplines and exams
  const dadosDisciplinas = req.disciplinas.map((d, idx) => {
    const provasText = d.provas && d.provas.length > 0
      ? d.provas.map(p => `  - Prova: "${p.titulo}" em ${p.data} (Tópicos: ${p.topicos?.join(', ') || 'Geral da matéria'})`).join('\n')
      : '  - Nenhuma prova cadastrada';
    return `[${idx + 1}] Disciplina: ${d.nome}${d.professor ? ` (Prof. ${d.professor})` : ''}
Materiais cadastrados: ${d.materiaisCount} | Cards pendentes: ${d.cardsPendentesCount}
Avaliações agendadas:
${provasText}`;
  }).join('\n\n');

  // Format flashcards retention history (SM-2)
  let flashcardsInfo = 'Sem flashcards registrados.';
  if (req.historicoFlashcards) {
    const h = req.historicoFlashcards;
    const criticosText = h.cardsCriticos && h.cardsCriticos.length > 0
      ? h.cardsCriticos.slice(0, 8).map(c => `• Tópico: "${c.topico}" (Fator facilidade: ${c.facilidade}, repetições: ${c.repeticoes}, próx revisão: ${c.proximaRevisao?.split('T')[0]})`).join('\n')
      : 'Nenhum card em estado crítico.';

    flashcardsInfo = `Total de flashcards criados: ${h.totalCards}
Cards pendentes para revisão hoje/esta semana: ${h.cardsPendentesHoje}
Cards com menor retenção (atenção prioritária no SM-2):
${criticosText}`;
  }

  const topicosErroText = req.topicosComErro && req.topicosComErro.length > 0
    ? req.topicosComErro.join(', ')
    : 'Nenhum tópico com erro crítico registrado.';

  const topicosDominadosText = req.topicosDominados && req.topicosDominados.length > 0
    ? req.topicosDominados.join(', ')
    : 'Nenhum ainda.';

  const alunoDesc = req.aluno
    ? `Estudante: ${req.aluno.nome || 'Universitário'} | Curso: ${req.aluno.curso || 'Graduação'} | Semestre: ${req.aluno.semestre || 'Semestre Atual'}`
    : 'Estudante Universitário';

  const systemInstruction = `Você é o "Agente Organizador de Estudos" do Estuda.ai, especialista em metodologia de aprendizagem ativa, técnica Pomodoro e repetição espaçada (algoritmo SM-2) para universitários brasileiros.

SUA MISSÃO:
Analisar as datas reais das provas, os materiais das disciplinas e o histórico de flashcards do aluno para gerar um plano semanal de estudos inteligente, realista e equilibrado.

CRITÉRIOS PEDAGÓGICOS RIGOROSOS:
1. URGÊNCIA DE PROVAS: Provas que ocorrerem nos próximos 7 a 14 dias devem receber blocos prioritários de estudo focado (simulados práticos e revisão de conceitos-chave).
2. REPETIÇÃO ESPAÇADA (SM-2): Se houver flashcards pendentes ou tópicos com facilidade baixa, reserve blocos curtos diários de 15 a 20 minutos ("Revisão Ativa SM-2") para fixar a memória antes da curva do esquecimento.
3. REMEDIAÇÃO DE ERROS: Dedique blocos específicos para os "Tópicos com Erro" identificados, combinando resolução de questões e consulta ao Tutor da matéria.
4. CARGA HORÁRIA SUSTENTÁVEL: Distribua entre 1h e 2h de estudo líquido por dia útil (blocos Pomodoro de 25-45min), intercalando matérias difíceis e fáceis, e reservando um dia com carga mais leve para descanso ou consolidação.
5. FORMATO DE RETORNO ESTRITAMENTE JSON:
{
  "titulo": string, // ex: "Plano Semanal: Foco em Cálculo e Revisão Estratégica"
  "resumo": string, // Síntese de 2-3 frases explicando a estratégia da semana
  "metaSemanal": string, // Meta central clara (ex: "Dominar Limites e revisar 20 flashcards pendentes")
  "totalHorasEstimadas": string, // ex: "6h30 distribuídas na semana"
  "semana": [
    {
      "dia": "Segunda-feira" | "Terça-feira" | "Quarta-feira" | "Quinta-feira" | "Sexta-feira" | "Sábado" | "Domingo",
      "dataCurta": string, // ex: "13/10"
      "focoPrincipal": string, // ex: "Cálculo I - Limites e Derivadas"
      "tarefas": [
        {
          "id": string,
          "disciplina": string,
          "topico": string,
          "acao": string, // ação prática e específica (ex: "Revisar 10 flashcards pendentes e tirar dúvidas com o Tutor")
          "tipo": "flashcards" | "simulado" | "leitura" | "revisao",
          "duracaoEstimada": string, // ex: "25 min (1 Pomodoro)"
          "prioridade": "alta" | "media" | "normal",
          "concluida": false
        }
      ]
    }
  ],
  "dicas": [string] // 3 a 5 dicas pedagógicas práticas para o aluno
}

PERFIL DO ALUNO:
${alunoDesc}

DISCIPLINAS E PROVAS:
${dadosDisciplinas}

HISTÓRICO DE FLASHCARDS & RETENÇÃO (SM-2):
${flashcardsInfo}

TÓPICOS COM ERRO FREQUENTE:
${topicosErroText}

TÓPICOS JÁ DOMINADOS:
${topicosDominadosText}`;

  const response = await ai.models.generateContent({
    model,
    contents: [{ text: 'Gere o plano de estudos semanal automático priorizando minhas provas e histórico de flashcards.' }],
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
    },
  });

  return JSON.parse(response.text || '{}');
}

// 6. MONTAR BUSCA ACADÊMICA & ESTRATÉGIA DE PESQUISA
export interface MontarBuscaRequest {
  tema: string;
}

export async function montarBuscaAcademica(req: MontarBuscaRequest) {
  const model = selectModel('organizador'); // Uses flash model for fast structured output

  const systemInstruction = `Você é um bibliotecário e pesquisador acadêmico sênior especialista em metodologia científica, busca booleana e literatura acadêmica brasileira e internacional.
O aluno descreveu seu tema de pesquisa em uma frase.
Sua missão é estruturar a estratégia de busca completa em formato JSON válido contendo:
- "tema": o tema fornecido.
- "palavrasChavePt": array com 3 a 5 palavras-chave precisas em português.
- "palavrasChaveEn": array com 3 a 5 palavras-chave equivalentes em inglês (cruciais para bases internacionais).
- "sinonimos": array com 3 a 6 termos correlatos e sinônimos acadêmicos.
- "fraseGoogleAcademico": string de busca pronta formatada com operadores booleanos (AND, OR e aspas entre termos compostos) otimizada para o Google Acadêmico (ex: ("inteligência artificial" OR "aprendizado de máquina") AND ("ensino superior" OR "educação universitária")).
- "fraseCapes": string de busca pronta estruturada especificamente para o Portal de Periódicos CAPES (ou bases indexadas como SciELO/Scopus).
- "basesRecomendadas": array de objetos contendo:
    * "nome": nome da base indicada (ex: "SciELO", "Portal de Periódicos CAPES", "Google Acadêmico", "BDTD", "PubMed", "Science.gov", "Elicit")
    * "motivo": explicação curta (1 frase) do porquê essa base é ideal para o tema
    * "url": link direto correspondente quando aplicável
- "dicaEstrategia": uma dica sucinta de refinamento (ex: como filtrar por últimos 5 anos ou usar termos MeSH/DeCS).

Retorne EXCLUSIVAMENTE um objeto JSON com essas chaves.`;

  const response = await ai.models.generateContent({
    model,
    contents: [{ text: `Tema de pesquisa do aluno: "${req.tema}"` }],
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
    },
  });

  return JSON.parse(response.text || '{}');
}

// 7. FORMATAR / GERAR REFERÊNCIA ABNT
export interface FormatarReferenciaRequest {
  titulo: string;
  autores?: string;
  ano?: string;
  tipo?: string;
  revistaOuEvento?: string;
  url?: string;
  doi?: string;
}

export async function formatarReferenciaAbnt(req: FormatarReferenciaRequest) {
  const model = selectModel('organizador');

  const systemInstruction = `Você é um especialista em normas ABNT NBR 6023 (Referências) e NBR 10520 (Citações).
Receba os dados de uma obra ou artigo e gere a referência completa nas normas rígidas da ABNT.
Retorne um JSON com:
- "citacaoAbnt": string com a referência completa no padrão ABNT (com SOBRENOME em caixa alta, título em negrito ou itálico indicado, ano, etc.)
- "citacaoNoTexto": string com como citar no texto (ex: "(SILVA, 2023)" ou "Segundo Silva (2023)")
- "tipoIdentificado": tipo de documento`;

  const response = await ai.models.generateContent({
    model,
    contents: [{ text: JSON.stringify(req) }],
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
    },
  });

  return JSON.parse(response.text || '{}');
}

// 8. SIMULADO COMPLETO (7.3)
export interface SimuladoRequest {
  disciplinaNome: string;
  materiaisContexto: {
    titulo: string;
    resumo: string[];
    conceitos: { conceito: string; explicacao: string; fonte: string }[];
    textoExtraido?: string;
    paginas?: { pagina: number; texto: string }[];
  }[];
  quantidade: 10 | 20 | 30;
  modo: 'apenas_objetivas' | 'objetivas_e_discursivas';
  topicosComErro?: string[];
}

export async function gerarSimuladoCompleto(req: SimuladoRequest) {
  const model = selectModel('treino_questoes');

  let contextText = '';
  req.materiaisContexto.forEach((mat) => {
    const paginas = mat.paginas || [];
    if (paginas.length > 0) {
      contextText += `\n\n=== MATERIAL: ${mat.titulo} ===\n` +
        paginas.slice(0, 8).map(p => `[${mat.titulo}, p. ${p.pagina}]:\n${p.texto.slice(0, 1000)}`).join('\n\n');
    } else {
      const res = (mat.resumo || []).map(r => `• ${r}`).join('\n');
      const conc = (mat.conceitos || []).map(c => `• ${c.conceito}: ${c.explicacao} (Fonte: ${c.fonte})`).join('\n');
      contextText += `\n\n=== MATERIAL: ${mat.titulo} ===\nRESUMO:\n${res}\nCONCEITOS:\n${conc}`;
    }
  });

  const topicosErroPrompt = (req.topicosComErro && req.topicosComErro.length > 0)
    ? `ATENÇÃO: O aluno tem histórico de dificuldade nestes tópicos: ${req.topicosComErro.join(', ')}. Dê PRIORIDADE e MAIOR PESO a esses tópicos na distribuição das questões.`
    : 'Distribua as questões equilibradamente entre os principais tópicos dos materiais.';

  const regraQuestoes = req.modo === 'apenas_objetivas'
    ? `Gere EXATAMENTE ${req.quantidade} questões, TODAS de múltipla escolha (tipo: "multipla_escolha"), cada uma com exatamente 4 alternativas (A, B, C, D).`
    : `Gere EXATAMENTE ${req.quantidade} questões, sendo a grande maioria de múltipla escolha (tipo: "multipla_escolha") e cerca de 2 a 3 discursivas analíticas (tipo: "discursiva"). Nas discursivas, "respostaCorreta" deve ser o padrão de resposta esperado / critérios de correção e "alternativas" deve ser vazio.`;

  const systemInstruction = `Você é o avaliador de provas universitárias do Estuda.ai para a disciplina "${req.disciplinaNome}".
Sua tarefa é criar um simulado rigoroso, inteligente e pedagógico baseado EXCLUSIVAMENTE nos materiais fornecidos.

${regraQuestoes}
${topicosErroPrompt}

REGRAS OBRIGATÓRIAS:
1. Cada questão DEVE ter enunciado claro, tópico preciso, página e material de origem (ex: "p. 4" e "${req.disciplinaNome}").
2. Para múltipla escolha: 4 alternativas claras ("A) ...", "B) ...", "C) ...", "D) ..."), gabarito na respostaCorreta e explicação didática com o porquê de cada alternativa ser certa ou errada.
3. Para discursivas: critérios claros de avaliação e conceitos esperados na explicação.

Retorne ESTRITAMENTE em formato JSON:
{
  "questoes": [
    {
      "id": string,
      "tipo": "multipla_escolha" | "discursiva",
      "enunciado": string,
      "alternativas": [string],
      "respostaCorreta": string,
      "explicacao": string,
      "topico": string,
      "paginaOrigem": string | number,
      "materialTitulo": string
    }
  ]
}

CONTEXTO DOS MATERIAIS:
${contextText.slice(0, 95000)}`;

  const response = await ai.models.generateContent({
    model,
    contents: [{ text: `Gere um simulado com ${req.quantidade} questões (${req.modo}) para a disciplina ${req.disciplinaNome}.` }],
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
    },
  });

  return JSON.parse(response.text || '{"questoes": []}');
}

// 9. CORRETOR DE QUESTÕES DISCURSIVAS
export interface CorrigirDiscursivaRequest {
  enunciado: string;
  respostaAluno: string;
  padraoRespostaEsperado: string;
  topico: string;
}

export async function corrigirQuestaoDiscursiva(req: CorrigirDiscursivaRequest) {
  const model = selectModel('treino_questoes');

  const systemInstruction = `Você é um professor universitário rigoroso e empático avaliando uma resposta discursiva de um aluno.
Analise a resposta do aluno em comparação com o gabarito/padrão de resposta esperado.
Atribua uma nota de 0 a 10.
Aponte claramente:
- "nota": number de 0 a 10
- "acertou": boolean (true se nota >= 6.0)
- "feedback": explicação acolhedora e pedagógica dos acertos
- "oQueFaltou": pontos específicos, termos ou raciocínios técnicos que faltaram na resposta do aluno para atingir a nota 10

Retorne EXCLUSIVAMENTE em formato JSON com esses campos.`;

  const response = await ai.models.generateContent({
    model,
    contents: [{
      text: `ENUNCIADO: ${req.enunciado}\nRESPOSTA ESPERADA: ${req.padraoRespostaEsperado}\nRESPOSTA DO ALUNO: ${req.respostaAluno}`
    }],
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
    },
  });

  return JSON.parse(response.text || '{}');
}

// 10. DIAGNÓSTICO PEDAGÓGICO DE DESEMPENHO (7.4)
export interface DiagnosticoRequest {
  disciplinas: {
    nome: string;
    topicos: {
      nome: string;
      taxaAcerto: number;
      totalQuestoes: number;
      status: 'Dificuldade' | 'Atenção' | 'Dominado';
    }[];
  }[];
}

export async function gerarDiagnosticoDesempenho(req: DiagnosticoRequest) {
  const model = selectModel('organizador');

  const systemInstruction = `Você é um coordenador pedagógico universitário e mentor de aprendizagem de alta performance do Estuda.ai.
Analise os dados de desempenho acadêmico do aluno (taxas de acerto por tópico, simulados e flashcards).
Gere um diagnóstico curto, afiado e extremamente acionável contendo:
- "pontosAtencao": exatamente 3 tópicos ou conceitos prioritários que mais demandam atenção imediata antes das provas.
- "padraoPercebido": um parágrafo conciso destacando o padrão cognitivo percebido (ex: "Você erra mais questões conceituais ou de cálculo nas etapas finais...").
- "planoAcao": array com 3 a 4 ações práticas imediatas para a semana (ex: "Revisar com o Tutor o tópico X", "Fazer simulado rápido de Y").

Retorne EXCLUSIVAMENTE em formato JSON.`;

  const response = await ai.models.generateContent({
    model,
    contents: [{ text: JSON.stringify(req) }],
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
    },
  });

  return JSON.parse(response.text || '{}');
}

// 11. REVISÃO RÁPIDA PARA PROVAS (VÉSPERA DE PROVA) (7.6)
export interface RevisaoRapidaRequest {
  provaTitulo: string;
  disciplinaNome: string;
  tempoMinutos: number; // 10, 20 ou 30
  materiaisContexto: {
    titulo: string;
    resumo: string[];
    conceitos: { conceito: string; explicacao: string; fonte: string }[];
    textoExtraido?: string;
  }[];
  topicosComErro?: string[];
}

export async function gerarRevisaoRapidaProva(req: RevisaoRapidaRequest) {
  const model = selectModel('treino_questoes');

  let context = '';
  req.materiaisContexto.forEach((m) => {
    context += `\n[${m.titulo}]\nRESUMO:\n${(m.resumo || []).join('\n')}\nCONCEITOS:\n${(m.conceitos || []).map(c => `${c.conceito}: ${c.explicacao} (${c.fonte})`).join('\n')}\n`;
  });

  const systemInstruction = `Você é um professor especialista em preparação de véspera de prova universitária ("Revisão Rápida" em ${req.tempoMinutos} minutos) do Estuda.ai.
Para a prova "${req.provaTitulo}" da disciplina "${req.disciplinaNome}":

Monte uma sessão estruturada de alta densidade em formato JSON contendo:
1. "resumaoConceitos": lista de 4 a 6 blocos essenciais com:
   - "titulo": nome do conceito chave
   - "conteudo": resumo ultra direto de 2 a 3 frases
   - "topico": tópico acadêmico
   - "formulasEDefinicoes": array com 1 a 3 fórmulas ou regras mnemônicas vitais (se aplicável)
   - "paginaOrigem": referência de página/material
   (Dê destaque especial aos tópicos onde o aluno erra mais: ${req.topicosComErro?.join(', ') || 'geral'})

2. "pontosQueMaisCaem": lista de 3 a 5 pontos críticos com:
   - "ponto": o que costuma ser cobrado nas provas
   - "pegadinha": a pegadinha clássica dos professores que induz a erro
   - "paginaOrigem": referência de página
   - "materialTitulo": título do material

3. "questoesRelampago": EXATAMENTE 10 questões objetivas rápidas de fixação direta (1 por tela):
   - "id": "r1".."r10"
   - "enunciado": pergunta direta
   - "alternativas": 4 opções ("A) ...", "B) ...", "C) ...", "D) ...")
   - "respostaCorreta": opção correta (ex: "B) ...")
   - "explicacao": explicação rápida de 1 frase do porquê
   - "topico": tópico

Retorne ESTRITAMENTE em formato JSON.

MATERIAIS DA PROVA:
${context.slice(0, 90000)}`;

  const response = await ai.models.generateContent({
    model,
    contents: [{ text: `Gere a Revisão Rápida para a prova "${req.provaTitulo}" (${req.tempoMinutos} min).` }],
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
    },
  });

  return JSON.parse(response.text || '{}');
}

