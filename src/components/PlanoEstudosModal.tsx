import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  Sparkles,
  Clock,
  CheckCircle2,
  Circle,
  Play,
  RotateCcw,
  BookOpen,
  Bot,
  Award,
  CreditCard,
  Zap,
  Edit2,
  ChevronRight,
  Flame,
} from 'lucide-react';
import { PlanoEstudoSemanal, TarefaEstudo, Disciplina, Prova, Flashcard } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

interface PlanoEstudosModalProps {
  isOpen: boolean;
  onClose: () => void;
  disciplinas: Disciplina[];
  provas: Prova[];
  flashcardsPendentes?: Flashcard[];
  onIniciarAtividade?: (atividade: TarefaEstudo) => void;
}

const DIAS_SEMANA_DEFAULT: Record<string, number> = {
  Segunda: 120, // minutos
  Terça: 120,
  Quarta: 90,
  Quinta: 120,
  Sexta: 90,
  Sábado: 180,
  Domingo: 60,
};

export const PlanoEstudosModal: React.FC<PlanoEstudosModalProps> = ({
  isOpen,
  onClose,
  disciplinas,
  provas,
  flashcardsPendentes = [],
  onIniciarAtividade,
}) => {
  const { user, profile, stats } = useAuth();

  const [disponibilidade, setDisponibilidade] = useState<Record<string, number>>(DIAS_SEMANA_DEFAULT);
  const [editandoDisponibilidade, setEditandoDisponibilidade] = useState(false);
  const [plano, setPlano] = useState<PlanoEstudoSemanal | null>(null);
  const [carregandoPlano, setCarregandoPlano] = useState(false);
  const [gerandoPlano, setGerandoPlano] = useState(false);

  // Carregar disponibilidade e plano salvos no Firestore
  useEffect(() => {
    if (!user || !isOpen) return;

    const carregarPlano = async () => {
      try {
        setCarregandoPlano(true);
        const docSnap = await getDoc(doc(db, 'users', user.uid, 'planoEstudos', 'atual'));
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.plano) setPlano(data.plano as PlanoEstudoSemanal);
          if (data.disponibilidade) setDisponibilidade(data.disponibilidade);
        } else {
          // Fallback localStorage
          const local = localStorage.getItem(`estuda_plano_${user.uid}`);
          if (local) setPlano(JSON.parse(local));
        }
      } catch (err) {
        console.warn('Erro ao carregar plano de estudos:', err);
      } finally {
        setCarregandoPlano(false);
      }
    };

    carregarPlano();
  }, [user, isOpen]);

  // Salvar plano no Firestore e LocalStorage
  const persistirPlano = async (novoPlano: PlanoEstudoSemanal, novaDisp?: Record<string, number>) => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'users', user.uid, 'planoEstudos', 'atual'), {
        plano: novoPlano,
        disponibilidade: novaDisp || disponibilidade,
        updatedAt: new Date().toISOString(),
      });
      localStorage.setItem(`estuda_plano_${user.uid}`, JSON.stringify(novoPlano));
    } catch (err) {
      console.warn('Erro ao salvar plano no Firestore:', err);
      localStorage.setItem(`estuda_plano_${user.uid}`, JSON.stringify(novoPlano));
    }
  };

  // Gerar Plano com Gemini
  const handleGerarPlano = async () => {
    if (!user) return;

    setGerandoPlano(true);
    try {
      const payload = {
        aluno: {
          nome: profile?.nome || 'Aluno',
          curso: profile?.curso || 'Graduação',
          semestre: profile?.semestre || 'Semestre atual',
        },
        disciplinas: disciplinas.map((d) => ({
          id: d.id,
          nome: d.nome,
          professor: d.professor,
          cor: d.cor,
          provas: provas.filter((p) => p.disciplinaId === d.id),
          cardsPendentesCount: flashcardsPendentes.filter((c) => c.disciplinaId === d.id).length,
          materiaisCount: 4,
        })),
        historicoFlashcards: {
          totalCards: flashcardsPendentes.length + 20,
          cardsPendentesHoje: flashcardsPendentes.length,
        },
        topicosComErro: stats?.topicosComErro || [],
        topicosDominados: stats?.topicosDominados || [],
        disponibilidadePorDia: disponibilidade,
      };

      const res = await fetch('/api/organizador', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data: PlanoEstudoSemanal = await res.json();
        setPlano(data);
        await persistirPlano(data);
        setEditandoDisponibilidade(false);
      }
    } catch (err) {
      console.warn('Erro ao gerar plano semanal:', err);
    } finally {
      setGerandoPlano(false);
    }
  };

  // Marcar bloco como feito ou mover para o dia seguinte (Item 7.5.4)
  const handleToggleConcluido = async (diaIndex: number, tarefaIndex: number) => {
    if (!plano) return;

    const novoPlano = { ...plano };
    const diaAtual = novoPlano.semana[diaIndex];
    if (!diaAtual) return;

    const tarefa = diaAtual.tarefas[tarefaIndex];
    if (!tarefa) return;

    tarefa.concluida = !tarefa.concluida;

    setPlano(novoPlano);
    await persistirPlano(novoPlano);
  };

  // Rolar tarefas não feitas para o dia seguinte (Item 7.5.4)
  const handleRolarTarefasNaoFeitas = async (diaIndexOrigem: number) => {
    if (!plano) return;
    const novoPlano = { ...plano };
    const diaOrigem = novoPlano.semana[diaIndexOrigem];
    const proximoDia = novoPlano.semana[diaIndexOrigem + 1];

    if (!diaOrigem || !proximoDia) return;

    const naoFeitas = diaOrigem.tarefas.filter((t) => !t.concluida);
    if (naoFeitas.length === 0) return;

    // Remove do dia origem e adiciona no próximo dia
    diaOrigem.tarefas = diaOrigem.tarefas.filter((t) => t.concluida);
    proximoDia.tarefas = [...naoFeitas, ...proximoDia.tarefas];

    setPlano(novoPlano);
    await persistirPlano(novoPlano);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col justify-between">
        {/* Cabeçalho */}
        <div className="p-6 sm:p-7 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-600/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                Plano de Estudos Semanal com IA
              </h3>
              <p className="text-xs text-slate-400">
                Organizado dinamicamente por provas próximas, flashcards vencidos e tópicos difíceis.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setEditandoDisponibilidade((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 text-purple-600" />
              <span>Meus Horários</span>
            </button>

            <button
              onClick={handleGerarPlano}
              disabled={gerandoPlano}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-purple-600/20 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{gerandoPlano ? 'Otimizando plano...' : 'Refazer plano'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* =====================================================================
            EDIÇÃO DE DISPONIBILIDADE DE HORÁRIOS (Item 7.5.1)
        ===================================================================== */}
        {editandoDisponibilidade && (
          <div className="p-6 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Tempo disponível para estudar por dia da semana (em minutos):
              </span>
              <button
                onClick={() => setEditandoDisponibilidade(false)}
                className="text-xs font-bold text-purple-600 hover:underline"
              >
                Salvar horários
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {Object.keys(disponibilidade).map((dia) => (
                <div
                  key={dia}
                  className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-1"
                >
                  <span className="text-[10px] font-bold text-slate-400 uppercase">
                    {dia}
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={15}
                    value={disponibilidade[dia]}
                    onChange={(e) =>
                      setDisponibilidade((prev) => ({
                        ...prev,
                        [dia]: Number(e.target.value),
                      }))
                    }
                    className="w-full text-center font-black text-sm text-purple-600 dark:text-purple-400 bg-transparent focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400 block">min</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =====================================================================
            LISTA DOS DIAS E BLOCOS DE ESTUDO (Item 7.5.3)
        ===================================================================== */}
        <div className="p-6 sm:p-7 space-y-6 flex-1">
          {carregandoPlano || gerandoPlano ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-400">
                {gerandoPlano
                  ? 'O Gemini está distribuindo as matérias pelos seus horários disponíveis...'
                  : 'Carregando plano semanal...'}
              </p>
            </div>
          ) : !plano ? (
            <div className="py-16 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-3">
              <Calendar className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
              <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Nenhum plano gerado ainda
              </h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Clique no botão abaixo para a IA montar seu cronograma semanal automático baseado nas suas provas e horários.
              </p>
              <button
                onClick={handleGerarPlano}
                className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Montar meu plano semanal</span>
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Resumo do Plano */}
              <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/60 flex items-center justify-between text-xs">
                <span className="font-bold text-purple-900 dark:text-purple-200">
                  {plano.titulo || 'Plano de Estudos da Semana'}
                </span>
                <span className="text-[11px] text-purple-700 dark:text-purple-300">
                  {plano.resumo}
                </span>
              </div>

              {/* Dias da Semana com Blocos */}
              <div className="space-y-4">
                {plano.semana.map((diaItem, dIdx) => (
                  <div
                    key={dIdx}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-sm text-slate-900 dark:text-white">
                          {diaItem.dia}
                        </span>
                        {diaItem.focoPrincipal && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                            Foco: {diaItem.focoPrincipal}
                          </span>
                        )}
                      </div>

                      {dIdx + 1 < plano.semana.length && (
                        <button
                          onClick={() => handleRolarTarefasNaoFeitas(dIdx)}
                          title="Mover tarefas não concluídas para o próximo dia"
                          className="text-[11px] font-semibold text-slate-400 hover:text-purple-600 cursor-pointer flex items-center gap-1"
                        >
                          <span>Passar pendentes p/ amanhã</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {/* Blocos de Atividades */}
                    <div className="space-y-2">
                      {diaItem.tarefas.map((tarefa, tIdx) => (
                        <div
                          key={tIdx}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs transition-all ${
                            tarefa.concluida
                              ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/40 opacity-75'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-2xs'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <button
                              onClick={() => handleToggleConcluido(dIdx, tIdx)}
                              className="text-slate-400 hover:text-emerald-600 cursor-pointer shrink-0"
                            >
                              {tarefa.concluida ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                              ) : (
                                <Circle className="w-5 h-5" />
                              )}
                            </button>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-slate-900 dark:text-white truncate">
                                  {tarefa.disciplina}
                                </span>
                                <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                                  {tarefa.tipo || 'estudo'}
                                </span>
                                <span className="text-[11px] text-purple-600 dark:text-purple-400 font-bold shrink-0">
                                  {tarefa.duracaoEstimada}
                                </span>
                              </div>
                              <p
                                className={`text-[11px] truncate ${
                                  tarefa.concluida
                                    ? 'line-through text-slate-400'
                                    : 'text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {tarefa.acao} ({tarefa.topico})
                              </p>
                            </div>
                          </div>

                          {/* Botão de Ação Direta (Iniciar Atividade) */}
                          {onIniciarAtividade && !tarefa.concluida && (
                            <button
                              onClick={() => {
                                onClose();
                                onIniciarAtividade(tarefa);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/80 hover:bg-purple-600 text-purple-700 dark:text-purple-300 hover:text-white font-bold text-xs transition-colors cursor-pointer shrink-0"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>Iniciar</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
