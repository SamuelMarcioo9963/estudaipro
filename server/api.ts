import { Router, Request, Response } from 'express';
import {
  executarLeitor,
  executarTutor,
  gerarQuestoesTreino,
  gerarFlashcardsTreino,
  executarOrganizador,
  montarBuscaAcademica,
  formatarReferenciaAbnt,
  gerarSimuladoCompleto,
  corrigirQuestaoDiscursiva,
  gerarDiagnosticoDesempenho,
  gerarRevisaoRapidaProva,
} from './orchestrator';

export const apiRouter = Router();

// Health check
apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'Estuda.ai API', timestamp: new Date().toISOString() });
});

// 1. Leitor de Material
apiRouter.post('/leitor', async (req: Request, res: Response) => {
  try {
    const { titulo, disciplinaNome, tipo, texto, pdfBase64 } = req.body;
    if (!titulo || !disciplinaNome) {
      return res.status(400).json({ error: 'Título e nome da disciplina são obrigatórios.' });
    }
    if (!texto && !pdfBase64) {
      return res.status(400).json({ error: 'Envie o texto do material ou arquivo em PDF.' });
    }

    const resultado = await executarLeitor({
      titulo,
      disciplinaNome,
      tipo: tipo || 'texto',
      texto,
      pdfBase64,
    });

    return res.json(resultado);
  } catch (error: any) {
    console.error('API /leitor error:', error);
    return res.status(500).json({
      error: 'Falha ao processar material com o Leitor de IA.',
      detalhes: error?.message || String(error),
    });
  }
});

// 2. Tutor da Disciplina
apiRouter.post('/tutor', async (req: Request, res: Response) => {
  try {
    const { disciplinaNome, professor, materiaisContexto, historico, mensagem, modoAprofundado } = req.body;
    if (!disciplinaNome || !mensagem) {
      return res.status(400).json({ error: 'Disciplina e mensagem do aluno são obrigatórias.' });
    }

    const resultado = await executarTutor({
      disciplinaNome,
      professor,
      materiaisContexto: materiaisContexto || [],
      historico: historico || [],
      mensagem,
      modoAprofundado: !!modoAprofundado,
    });

    return res.json(resultado);
  } catch (error: any) {
    console.error('API /tutor error:', error);
    return res.status(500).json({
      error: 'Falha ao consultar o Tutor da disciplina.',
      detalhes: error?.message || String(error),
    });
  }
});

// 3. Treino: Gerar Questões
apiRouter.post('/treino/questoes', async (req: Request, res: Response) => {
  try {
    const { disciplinaNome, materiaisContexto, quantidade, topicoEspecifico } = req.body;
    if (!disciplinaNome || !materiaisContexto?.length) {
      return res.status(400).json({ error: 'Materiais da disciplina são necessários para gerar o simulado.' });
    }

    const resultado = await gerarQuestoesTreino({
      disciplinaNome,
      materiaisContexto,
      quantidade: quantidade || 4,
      topicoEspecifico,
    });

    return res.json(resultado);
  } catch (error: any) {
    console.error('API /treino/questoes error:', error);
    return res.status(500).json({
      error: 'Falha ao gerar questões de treino.',
      detalhes: error?.message || String(error),
    });
  }
});

// 4. Treino: Gerar Flashcards
apiRouter.post('/treino/flashcards', async (req: Request, res: Response) => {
  try {
    const { disciplinaNome, materiaisContexto, quantidade } = req.body;
    if (!disciplinaNome || !materiaisContexto?.length) {
      return res.status(400).json({ error: 'Materiais da disciplina são necessários para gerar flashcards.' });
    }

    const resultado = await gerarFlashcardsTreino({
      disciplinaNome,
      materiaisContexto,
      quantidade: quantidade || 6,
    });

    return res.json(resultado);
  } catch (error: any) {
    console.error('API /treino/flashcards error:', error);
    return res.status(500).json({
      error: 'Falha ao gerar flashcards.',
      detalhes: error?.message || String(error),
    });
  }
});

// 5. Organizador Semanal
apiRouter.post('/organizador', async (req: Request, res: Response) => {
  try {
    const {
      aluno,
      disciplinas,
      historicoFlashcards,
      topicosComErro,
      topicosDominados,
      diasDisponiveis,
    } = req.body;

    if (!disciplinas || !Array.isArray(disciplinas)) {
      return res.status(400).json({ error: 'Lista de disciplinas é necessária.' });
    }

    const resultado = await executarOrganizador({
      aluno,
      disciplinas,
      historicoFlashcards,
      topicosComErro: topicosComErro || [],
      topicosDominados: topicosDominados || [],
      diasDisponiveis,
    });

    return res.json(resultado);
  } catch (error: any) {
    console.error('API /organizador error:', error);
    return res.status(500).json({
      error: 'Falha ao planejar cronograma com o Organizador.',
      detalhes: error?.message || String(error),
    });
  }
});

// 6. Notificações Push FCM (Testes e Verificação de Alertas)
apiRouter.post('/notifications/test', async (req: Request, res: Response) => {
  try {
    const { tipo, titulo, mensagem, token } = req.body;
    return res.json({
      success: true,
      tipo: tipo || 'prova',
      titulo: titulo || 'Alerta de Estudos Estuda.ai',
      mensagem: mensagem || 'Você tem revisões ou provas agendadas.',
      token: token ? `${token.substring(0, 16)}...` : 'simulated_device',
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('API /notifications/test error:', error);
    return res.status(500).json({
      error: 'Falha ao processar teste de notificação.',
      detalhes: error?.message || String(error),
    });
  }
});

// 7. Administradores autorizados
export const getAdminEmails = (): string[] => {
  const envList =
    process.env.ADMIN_EMAILS ||
    'samuellemos.estudai@gmail.com,samuelplemos.adm@gmail.com,samuelmgt12@gmail.com';
  return envList
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
};

apiRouter.get('/admin/check', (req: Request, res: Response) => {
  const email = ((req.query.email as string) || '').toLowerCase().trim();
  const adminList = getAdminEmails();
  const isAdmin = email ? adminList.includes(email) : false;
  return res.json({
    email,
    isAdmin,
  });
});

// 8. Pesquisa Científica: Montar Busca com Gemini
apiRouter.post('/pesquisa/montar-busca', async (req: Request, res: Response) => {
  try {
    const { tema } = req.body;
    if (!tema || typeof tema !== 'string' || !tema.trim()) {
      return res.status(400).json({ error: 'Por favor, descreva o tema da pesquisa em uma frase.' });
    }

    const resultado = await montarBuscaAcademica({ tema: tema.trim() });
    return res.json(resultado);
  } catch (error: any) {
    console.error('API /pesquisa/montar-busca error:', error);
    return res.status(500).json({
      error: 'Falha ao estruturar estratégia de busca com a IA.',
      detalhes: error?.message || String(error),
    });
  }
});

// 9. Pesquisa Científica: Formatar Referência em ABNT
apiRouter.post('/pesquisa/formatar-abnt', async (req: Request, res: Response) => {
  try {
    const { titulo, autores, ano, tipo, revistaOuEvento, url, doi } = req.body;
    if (!titulo || !titulo.trim()) {
      return res.status(400).json({ error: 'O título do trabalho é obrigatório.' });
    }

    const resultado = await formatarReferenciaAbnt({
      titulo: titulo.trim(),
      autores: autores?.trim(),
      ano: ano?.trim(),
      tipo: tipo?.trim(),
      revistaOuEvento: revistaOuEvento?.trim(),
      url: url?.trim(),
      doi: doi?.trim(),
    });

    return res.json(resultado);
  } catch (error: any) {
    console.error('API /pesquisa/formatar-abnt error:', error);
    return res.status(500).json({
      error: 'Falha ao formatar referência em ABNT.',
      detalhes: error?.message || String(error),
    });
  }
});

// 10. Treino: Simulado Completo (7.3)
apiRouter.post('/treino/simulado', async (req: Request, res: Response) => {
  try {
    const { disciplinaNome, materiaisContexto, quantidade, modo, topicosComErro } = req.body;
    if (!disciplinaNome || !materiaisContexto?.length) {
      return res.status(400).json({ error: 'Materiais da disciplina são obrigatórios para gerar o simulado.' });
    }

    const resultado = await gerarSimuladoCompleto({
      disciplinaNome,
      materiaisContexto,
      quantidade: quantidade || 10,
      modo: modo || 'apenas_objetivas',
      topicosComErro: topicosComErro || [],
    });

    return res.json(resultado);
  } catch (error: any) {
    console.error('API /treino/simulado error:', error);
    return res.status(500).json({
      error: 'Falha ao gerar simulado com a IA.',
      detalhes: error?.message || String(error),
    });
  }
});

// 11. Treino: Corrigir Questão Discursiva (7.3)
apiRouter.post('/treino/corrigir-discursiva', async (req: Request, res: Response) => {
  try {
    const { enunciado, respostaAluno, padraoRespostaEsperado, topico } = req.body;
    if (!enunciado || !respostaAluno) {
      return res.status(400).json({ error: 'Enunciado e resposta do aluno são obrigatórios.' });
    }

    const resultado = await corrigirQuestaoDiscursiva({
      enunciado,
      respostaAluno,
      padraoRespostaEsperado: padraoRespostaEsperado || '',
      topico: topico || '',
    });

    return res.json(resultado);
  } catch (error: any) {
    console.error('API /treino/corrigir-discursiva error:', error);
    return res.status(500).json({
      error: 'Falha ao corrigir questão discursiva.',
      detalhes: error?.message || String(error),
    });
  }
});

// 12. Desempenho: Diagnóstico Pedagógico (7.4)
apiRouter.post('/desempenho/diagnostico', async (req: Request, res: Response) => {
  try {
    const { disciplinas } = req.body;
    if (!disciplinas || !Array.isArray(disciplinas)) {
      return res.status(400).json({ error: 'Métricas das disciplinas são necessárias.' });
    }

    const resultado = await gerarDiagnosticoDesempenho({ disciplinas });
    return res.json(resultado);
  } catch (error: any) {
    console.error('API /desempenho/diagnostico error:', error);
    return res.status(500).json({
      error: 'Falha ao gerar diagnóstico pedagógico.',
      detalhes: error?.message || String(error),
    });
  }
});

// 13. Provas: Revisão Rápida de Véspera de Prova (7.6)
apiRouter.post('/provas/revisao-rapida', async (req: Request, res: Response) => {
  try {
    const { provaTitulo, disciplinaNome, tempoMinutos, materiaisContexto, topicosComErro } = req.body;
    if (!provaTitulo || !disciplinaNome || !materiaisContexto?.length) {
      return res.status(400).json({ error: 'Título da prova e materiais são necessários para a revisão rápida.' });
    }

    const resultado = await gerarRevisaoRapidaProva({
      provaTitulo,
      disciplinaNome,
      tempoMinutos: tempoMinutos || 15,
      materiaisContexto,
      topicosComErro: topicosComErro || [],
    });

    return res.json(resultado);
  } catch (error: any) {
    console.error('API /provas/revisao-rapida error:', error);
    return res.status(500).json({
      error: 'Falha ao gerar Revisão Rápida de véspera de prova.',
      detalhes: error?.message || String(error),
    });
  }
});

