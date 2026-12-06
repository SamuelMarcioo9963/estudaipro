import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Clock,
  CheckCircle2,
  AlertCircle,
  Flag,
  ArrowRight,
  ArrowLeft,
  Award,
  Sparkles,
  RotateCcw,
  BookOpen,
  ChevronRight,
  FileText,
  BarChart2,
  Send,
} from 'lucide-react';
import {
  Disciplina,
  Material,
  QuestaoSimulado,
  SimuladoRegistro,
} from '../types';
import { useAuth } from '../contexts/AuthContext';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase';

interface SimuladoModalProps {
  disciplina: Disciplina;
  materiais: Material[];
  onClose: () => void;
  onSimuladoConcluido?: () => void;
}

export const SimuladoModal: React.FC<SimuladoModalProps> = ({
  disciplina,
  materiais,
  onClose,
  onSimuladoConcluido,
}) => {
  const {
    user,
    stats,
    incrementarUsoTutor,
    registrarTopicoErro,
    registrarTopicoDominado,
    adicionarXpEstudo,
    adicionarTempoEstudo,
  } = useAuth();

  // Estados: 'config' | 'gerando' | 'executando' | 'corrigindo_discursivas' | 'resultado'
  const [fase, setFase] = useState<
    'config' | 'gerando' | 'executando' | 'corrigindo_discursivas' | 'resultado'
  >('config');

  // Configuração
  const [materiaisSelecionados, setMateriaisSelecionados] = useState<string[]>(['todos']);
  const [quantidadeQuestoes, setQuantidadeQuestoes] = useState<10 | 20 | 30>(10);
  const [tempoMinutos, setTempoMinutos] = useState<number>(30); // 0 = sem limite
  const [modoQuestoes, setModoQuestoes] = useState<'apenas_objetivas' | 'objetivas_e_discursivas'>(
    'apenas_objetivas'
  );
  const [erroGeracao, setErroGeracao] = useState<string | null>(null);

  // Execução do Simulado
  const [questoes, setQuestoes] = useState<QuestaoSimulado[]>([]);
  const [indiceAtual, setIndiceAtual] = useState(0);
  const [tempoRestanteSegundos, setTempoRestanteSegundos] = useState<number>(30 * 60);
  const [tempoTotalGastoSegundos, setTempoTotalGastoSegundos] = useState<number>(0);
  const [respostasAluno, setRespostasAluno] = useState<Record<string, string>>({});
  const [marcadasRevisao, setMarcadasRevisao] = useState<Record<string, boolean>>({});

  // Resultado
  const [registroFinal, setRegistroFinal] = useState<SimuladoRegistro | null>(null);
  const [corrigindoIdx, setCorrigindoIdx] = useState(0);

  // Timer do Simulado
  useEffect(() => {
    if (fase !== 'executando') return;

    const timer = setInterval(() => {
      setTempoTotalGastoSegundos((prev) => prev + 1);

      if (tempoMinutos > 0) {
        setTempoRestanteSegundos((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            handleFinalizarSimulado();
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [fase, tempoMinutos]);

  // Formatação do tempo
  const formatarTempo = (segundos: number) => {
    const mins = Math.floor(segundos / 60);
    const segs = segundos % 60;
    return `${String(mins).padStart(2, '0')}:${String(segs).padStart(2, '0')}`;
  };

  // 1. Iniciar Simulado e Chamar Gemini
  const handleIniciarSimulado = async () => {
    setFase('gerando');
    setErroGeracao(null);

    try {
      const matsContexto =
        materiaisSelecionados.includes('todos')
          ? materiais
          : materiais.filter((m) => materiaisSelecionados.includes(m.id));

      if (matsContexto.length === 0) {
        throw new Error('Nenhum material selecionado com conteúdo disponível.');
      }

      const res = await fetch('/api/treino/simulado', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          disciplinaNome: disciplina.nome,
          materiaisContexto: matsContexto.map((m) => ({
            titulo: m.titulo,
            resumo: m.resumo || [],
            conceitos: m.conceitos || [],
            paginas: m.paginas || [],
          })),
          quantidade: quantidadeQuestoes,
          modo: modoQuestoes,
          topicosComErro: stats?.topicosComErro || [],
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Falha ao gerar simulado com a IA.');
      }

      const data = await res.json();
      const questoesRetornadas: QuestaoSimulado[] = data.questoes || [];

      if (questoesRetornadas.length === 0) {
        throw new Error('Não foi possível formular questões com os materiais selecionados.');
      }

      setQuestoes(questoesRetornadas);
      setIndiceAtual(0);
      setRespostasAluno({});
      setMarcadasRevisao({});
      setTempoRestanteSegundos(tempoMinutos > 0 ? tempoMinutos * 60 : 0);
      setTempoTotalGastoSegundos(0);
      setFase('executando');

      // Conta como uma geração no limite de uso mensal
      if (incrementarUsoTutor) {
        incrementarUsoTutor();
      }
    } catch (err: any) {
      console.error('Erro ao gerar simulado:', err);
      setErroGeracao(err?.message || 'Erro ao comunicar com a IA. Tente novamente.');
      setFase('config');
    }
  };

  const handleSelecionarAlternativa = (questaoId: string, alternativa: string) => {
    setRespostasAluno((prev) => ({
      ...prev,
      [questaoId]: alternativa,
    }));
  };

  const toggleMarcarRevisao = (questaoId: string) => {
    setMarcadasRevisao((prev) => ({
      ...prev,
      [questaoId]: !prev[questaoId],
    }));
  };

  // 2. Finalizar e Corrigir
  const handleFinalizarSimulado = async () => {
    const naoRespondidas = questoes.filter((q) => !respostasAluno[q.id]);
    if (naoRespondidas.length > 0) {
      const confirma = confirm(
        `Você ainda tem ${naoRespondidas.length} questão(ões) sem resposta. Deseja finalizar o simulado agora?`
      );
      if (!confirma) return;
    }

    setFase('corrigindo_discursivas');

    const questoesAvaliadas: QuestaoSimulado[] = [];
    let totalAcertos = 0;
    const acertosTopicoMap: Record<string, { acertos: number; total: number; porcentagem: number }> = {};

    for (let i = 0; i < questoes.length; i++) {
      setCorrigindoIdx(i + 1);
      const q = questoes[i];
      const respAluno = respostasAluno[q.id] || '';

      const topicoNome = q.topico || 'Geral';
      if (!acertosTopicoMap[topicoNome]) {
        acertosTopicoMap[topicoNome] = { acertos: 0, total: 0, porcentagem: 0 };
      }
      acertosTopicoMap[topicoNome].total += 1;

      if (q.tipo === 'multipla_escolha') {
        const letraCorreta = (q.respostaCorreta || '').trim().charAt(0).toUpperCase();
        const letraAluno = respAluno.trim().charAt(0).toUpperCase();
        const acertou = Boolean(letraAluno && letraAluno === letraCorreta);

        if (acertou) {
          totalAcertos += 1;
          acertosTopicoMap[topicoNome].acertos += 1;
          if (registrarTopicoDominado) registrarTopicoDominado(topicoNome);
        } else {
          // Questão errada -> vira flashcard e entra no registro de dificuldades
          if (registrarTopicoErro) registrarTopicoErro(topicoNome);
          criarFlashcardAutomaticoDeErro(q);
        }

        questoesAvaliadas.push({
          ...q,
          respostaAluno: respAluno,
          acertou,
        });
      } else {
        // Discursiva: Corrigida pelo Gemini
        try {
          const res = await fetch('/api/treino/corrigir-discursiva', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              enunciado: q.enunciado,
              respostaAluno: respAluno || 'O aluno não respondeu esta questão.',
              padraoRespostaEsperado: q.respostaCorreta || q.explicacao,
              topico: q.topico,
            }),
          });

          if (res.ok) {
            const data = await res.json();
            const acertou = Boolean(data.acertou);
            if (acertou) {
              totalAcertos += (data.nota || 6) / 10;
              acertosTopicoMap[topicoNome].acertos += 1;
              if (registrarTopicoDominado) registrarTopicoDominado(topicoNome);
            } else {
              if (registrarTopicoErro) registrarTopicoErro(topicoNome);
              criarFlashcardAutomaticoDeErro(q);
            }

            questoesAvaliadas.push({
              ...q,
              respostaAluno: respAluno,
              notaDiscursiva: data.nota || 0,
              feedbackDiscursiva: data.feedback || '',
              acertou,
            });
          } else {
            questoesAvaliadas.push({
              ...q,
              respostaAluno: respAluno,
              acertou: false,
            });
          }
        } catch {
          questoesAvaliadas.push({
            ...q,
            respostaAluno: respAluno,
            acertou: false,
          });
        }
      }
    }

    // Calcular porcentagens por tópico
    Object.keys(acertosTopicoMap).forEach((top) => {
      const item = acertosTopicoMap[top];
      item.porcentagem = Math.round((item.acertos / item.total) * 100);
    });

    // Nota final de 0 a 10
    const notaFinal = Math.round(((totalAcertos / questoes.length) * 10) * 10) / 10;

    const registro: SimuladoRegistro = {
      id: 'sim_' + Date.now(),
      disciplinaId: disciplina.id,
      disciplinaNome: disciplina.nome,
      data: new Date().toISOString().split('T')[0],
      quantidadeQuestoes: questoes.length,
      tempoLimiteMinutos: tempoMinutos,
      tempoGastoSegundos: tempoTotalGastoSegundos,
      nota: notaFinal,
      acertos: Math.round(totalAcertos),
      total: questoes.length,
      questoes: questoesAvaliadas,
      acertosPorTopico: acertosTopicoMap,
      criadoEm: new Date().toISOString(),
    };

    // Salvar histórico no Firestore
    if (user) {
      try {
        await addDoc(
          collection(db, 'users', user.uid, 'disciplinas', disciplina.id, 'simulados'),
          registro
        );
      } catch (err) {
        console.warn('Erro ao salvar simulado no Firestore:', err);
      }
    }

    // Bônus de XP pelo simulado completado
    if (adicionarXpEstudo) {
      const xpGanha = Math.round(50 + totalAcertos * 10);
      adicionarXpEstudo(xpGanha, `Simulado concluído (${notaFinal}/10)`);
    }

    // Registro de tempo de estudo acumulado (minutos e segundos)
    if (adicionarTempoEstudo && tempoTotalGastoSegundos > 0) {
      adicionarTempoEstudo(tempoTotalGastoSegundos, `Simulado: ${disciplina.nome}`);
    }

    setRegistroFinal(registro);
    setFase('resultado');
    if (onSimuladoConcluido) onSimuladoConcluido();
  };

  // Transforma questão errada em flashcard no Firestore
  const criarFlashcardAutomaticoDeErro = async (q: QuestaoSimulado) => {
    if (!user) return;
    try {
      const hoje = new Date().toISOString().split('T')[0];
      await addDoc(
        collection(db, 'users', user.uid, 'disciplinas', disciplina.id, 'cards'),
        {
          pergunta: q.enunciado,
          resposta: `Resposta correta: ${q.respostaCorreta}\n\nExplicação: ${q.explicacao}`,
          topico: q.topico || 'Simulado',
          origem: `Simulado (${disciplina.nome}) - ${q.paginaOrigem ? `p. ${q.paginaOrigem}` : ''}`,
          proximaRevisao: hoje,
          intervalo: 0,
          repeticoes: 0,
          facilidade: 2.5,
          acertosSeguidos: 0,
          createdAt: new Date().toISOString(),
        }
      );
    } catch (err) {
      console.warn('Erro ao criar flashcard de erro:', err);
    }
  };

  const questaoAtual = questoes[indiceAtual];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col justify-between">
        {/* =====================================================================
            FASE 1: CONFIGURAÇÃO DO SIMULADO
        ===================================================================== */}
        {fase === 'config' && (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-600/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    Criar Simulado: {disciplina.nome}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Questões balanceadas e priorização nos tópicos que você mais erra.
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {erroGeracao && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{erroGeracao}</span>
              </div>
            )}

            <div className="space-y-4 text-xs">
              {/* Seleção de Materiais */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Materiais para a prova:
                </label>
                <div className="space-y-1.5 max-h-40 overflow-y-auto p-1">
                  <label className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={materiaisSelecionados.includes('todos')}
                      onChange={(e) => {
                        if (e.target.checked) setMateriaisSelecionados(['todos']);
                        else setMateriaisSelecionados([]);
                      }}
                      className="rounded text-purple-600"
                    />
                    <span className="font-bold text-slate-900 dark:text-white">
                      Todos os materiais ({materiais.length})
                    </span>
                  </label>
                  {materiais.map((m) => (
                    <label
                      key={m.id}
                      className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer text-slate-700 dark:text-slate-300"
                    >
                      <input
                        type="checkbox"
                        disabled={materiaisSelecionados.includes('todos')}
                        checked={
                          materiaisSelecionados.includes('todos') ||
                          materiaisSelecionados.includes(m.id)
                        }
                        onChange={(e) => {
                          if (e.target.checked) {
                            setMateriaisSelecionados((prev) => [...prev, m.id]);
                          } else {
                            setMateriaisSelecionados((prev) => prev.filter((id) => id !== m.id));
                          }
                        }}
                        className="rounded text-purple-600"
                      />
                      <span className="truncate">{m.titulo}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Quantidade de Questões */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Número de Questões:
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[10, 20, 30].map((qtd) => (
                      <button
                        key={qtd}
                        type="button"
                        onClick={() => setQuantidadeQuestoes(qtd as any)}
                        className={`py-2 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                          quantidadeQuestoes === qtd
                            ? 'bg-purple-600 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {qtd}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tempo Limite */}
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Tempo de Prova:
                  </label>
                  <select
                    value={tempoMinutos}
                    onChange={(e) => setTempoMinutos(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
                  >
                    <option value={0}>Sem limite</option>
                    <option value={30}>30 minutos</option>
                    <option value={60}>60 minutos (1h)</option>
                    <option value={90}>90 minutos (1h30)</option>
                  </select>
                </div>

                {/* Tipo de Questões */}
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Formato:
                  </label>
                  <select
                    value={modoQuestoes}
                    onChange={(e) => setModoQuestoes(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="apenas_objetivas">Apenas Objetivas</option>
                    <option value="objetivas_e_discursivas">Objetivas e Discursivas</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                1 simulado consome 1 geração mensal da IA.
              </span>
              <button
                onClick={handleIniciarSimulado}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Começar simulado</span>
              </button>
            </div>
          </div>
        )}

        {/* =====================================================================
            FASE 2: GERANDO SIMULADO
        ===================================================================== */}
        {fase === 'gerando' && (
          <div className="p-12 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-purple-600/20 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto animate-pulse">
              <Sparkles className="w-7 h-7" />
            </div>
            <h3 className="font-black text-base text-slate-900 dark:text-white">
              Montando simulado inteligente...
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              O Gemini está lendo os materiais, mapeando os tópicos onde você mais erra e gerando {quantidadeQuestoes} questões com gabarito e fontes.
            </p>
          </div>
        )}

        {/* =====================================================================
            FASE 3: EXECUTANDO O SIMULADO
        ===================================================================== */}
        {fase === 'executando' && questaoAtual && (
          <div className="p-6 sm:p-7 space-y-5 flex-1 flex flex-col justify-between">
            {/* Header: Cronômetro e Navegação rápida */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 font-black text-xs">
                    Questão {indiceAtual + 1} de {questoes.length}
                  </span>
                  <span className="text-xs font-semibold text-slate-400 truncate max-w-[200px]">
                    {questaoAtual.topico}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {tempoMinutos > 0 && (
                    <div
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-xl font-mono text-xs font-bold ${
                        tempoRestanteSegundos < 300
                          ? 'bg-rose-100 dark:bg-rose-950 text-rose-600 animate-pulse'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatarTempo(tempoRestanteSegundos)}</span>
                    </div>
                  )}

                  <button
                    onClick={() => toggleMarcarRevisao(questaoAtual.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      marcadasRevisao[questaoAtual.id]
                        ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                        : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Revisar depois</span>
                  </button>
                </div>
              </div>

              {/* Barra de Questões (Grid de Navegação 1..N) */}
              <div className="flex flex-wrap gap-1.5">
                {questoes.map((q, idx) => {
                  const respondida = Boolean(respostasAluno[q.id]);
                  const marcada = Boolean(marcadasRevisao[q.id]);
                  const atual = idx === indiceAtual;

                  return (
                    <button
                      key={q.id}
                      onClick={() => setIndiceAtual(idx)}
                      className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer relative ${
                        atual
                          ? 'ring-2 ring-purple-600 bg-purple-600 text-white'
                          : respondida
                          ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {idx + 1}
                      {marcada && (
                        <span className="w-2 h-2 rounded-full bg-amber-500 absolute -top-0.5 -right-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Enunciado da Questão */}
            <div className="py-2 space-y-4">
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                  {questaoAtual.tipo === 'multipla_escolha' ? 'Múltipla Escolha' : 'Discursiva'} • {questaoAtual.materialTitulo || disciplina.nome}
                </span>
                <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                  {questaoAtual.enunciado}
                </p>
              </div>

              {/* Opções (Múltipla escolha) ou Textarea (Discursiva) */}
              {questaoAtual.tipo === 'multipla_escolha' ? (
                <div className="space-y-2">
                  {questaoAtual.alternativas?.map((alt, aIdx) => {
                    const selecionada = respostasAluno[questaoAtual.id] === alt;
                    return (
                      <div
                        key={aIdx}
                        onClick={() => handleSelecionarAlternativa(questaoAtual.id, alt)}
                        className={`p-3.5 rounded-2xl border text-xs sm:text-sm font-medium transition-all cursor-pointer flex items-center justify-between ${
                          selecionada
                            ? 'bg-purple-50 dark:bg-purple-950/60 border-purple-500 text-purple-900 dark:text-purple-100 shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <span>{alt}</span>
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            selecionada
                              ? 'border-purple-600 bg-purple-600 text-white'
                              : 'border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {selecionada && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2">
                  <textarea
                    rows={5}
                    value={respostasAluno[questaoAtual.id] || ''}
                    onChange={(e) => handleSelecionarAlternativa(questaoAtual.id, e.target.value)}
                    placeholder="Escreva sua resposta discursiva aqui..."
                    className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <p className="text-[11px] text-slate-400">
                    A IA avaliará os conceitos essenciais e atribuirá uma nota de 0 a 10 no final.
                  </p>
                </div>
              )}
            </div>

            {/* Rodapé: Navegação Anterior / Próximo / Finalizar */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <button
                disabled={indiceAtual === 0}
                onClick={() => setIndiceAtual((prev) => prev - 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400 disabled:opacity-40 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Anterior</span>
              </button>

              <div className="flex items-center gap-2">
                {indiceAtual + 1 < questoes.length ? (
                  <button
                    onClick={() => setIndiceAtual((prev) => prev + 1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs cursor-pointer"
                  >
                    <span>Próxima</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    onClick={handleFinalizarSimulado}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md shadow-emerald-600/20 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Finalizar simulado</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* =====================================================================
            FASE 4: CORRIGINDO QUESTÕES DISCURSIVAS
        ===================================================================== */}
        {fase === 'corrigindo_discursivas' && (
          <div className="p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-full border-4 border-purple-600 border-t-transparent animate-spin mx-auto" />
            <h3 className="font-black text-base text-slate-900 dark:text-white">
              Corrigindo simulado com a IA...
            </h3>
            <p className="text-xs text-slate-400">
              Avaliando respostas discursivas ({corrigindoIdx}/{questoes.length}) e cruzando acertos por tópico.
            </p>
          </div>
        )}

        {/* =====================================================================
            FASE 5: RESULTADO DO SIMULADO (Item 7.3)
        ===================================================================== */}
        {fase === 'resultado' && registroFinal && (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  Resultado do Simulado
                </h3>
                <p className="text-xs text-slate-400">
                  {disciplina.nome} • {registroFinal.data}
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Painel de Nota e Métricas */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-500/10 to-indigo-500/10 border border-purple-200 dark:border-purple-800 text-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                  Nota Final
                </span>
                <div className="text-3xl font-black text-purple-600 dark:text-purple-400 mt-1">
                  {registroFinal.nota} <span className="text-sm font-semibold text-slate-400">/ 10</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Acertos
                </span>
                <div className="text-3xl font-black text-slate-900 dark:text-white mt-1">
                  {registroFinal.acertos} <span className="text-sm font-semibold text-slate-400">/ {registroFinal.total}</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Tempo Usado
                </span>
                <div className="text-3xl font-black text-slate-900 dark:text-white mt-1">
                  {formatarTempo(registroFinal.tempoGastoSegundos)}
                </div>
              </div>
            </div>

            {/* Acerto por Tópico */}
            <div className="space-y-2">
              <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">
                Desempenho por Tópico:
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {Object.entries(registroFinal.acertosPorTopico).map(([topico, dados]) => (
                  <div
                    key={topico}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-slate-800 dark:text-slate-200 truncate">{topico}</span>
                      <span
                        className={
                          dados.porcentagem >= 70
                            ? 'text-emerald-600'
                            : dados.porcentagem >= 50
                            ? 'text-amber-500'
                            : 'text-rose-500'
                        }
                      >
                        {dados.porcentagem}% ({dados.acertos}/{dados.total})
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          dados.porcentagem >= 70
                            ? 'bg-emerald-500'
                            : dados.porcentagem >= 50
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${dados.porcentagem}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Correção Detalhada das Questões */}
            <div className="space-y-3">
              <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">
                Gabarito e Correção Detalhada:
              </h4>
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {registroFinal.questoes.map((q, idx) => (
                  <div
                    key={q.id}
                    className={`p-3.5 rounded-2xl border space-y-2 text-xs ${
                      q.acertou
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                        : 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-extrabold text-slate-900 dark:text-white">
                        {idx + 1}. {q.enunciado}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                          q.acertou
                            ? 'bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200'
                            : 'bg-rose-100 dark:bg-rose-900 text-rose-800 dark:text-rose-200'
                        }`}
                      >
                        {q.acertou ? 'Acertou' : 'Errou'}
                      </span>
                    </div>

                    <p className="text-slate-600 dark:text-slate-300">
                      <strong>Sua resposta:</strong> {q.respostaAluno || '(Sem resposta)'}
                    </p>

                    <p className="text-slate-800 dark:text-slate-200 font-semibold">
                      <strong>Gabarito / Esperado:</strong> {q.respostaCorreta}
                    </p>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      <strong>Explicação & Fonte:</strong> {q.explicacao} {q.paginaOrigem ? `[p. ${q.paginaOrigem}]` : ''}
                    </p>

                    {q.tipo === 'discursiva' && q.feedbackDiscursiva && (
                      <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200 text-[11px]">
                        <strong>Feedback da IA (Nota {q.notaDiscursiva}/10):</strong> {q.feedbackDiscursiva}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                Questões erradas foram salvas automaticamente como flashcards de revisão.
              </span>
              <button
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs cursor-pointer"
              >
                Concluir revisão
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
