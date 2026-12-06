import React, { useState } from 'react';
import {
  X,
  Trophy,
  Award,
  Zap,
  Flame,
  CheckCircle2,
  Lock,
  Layers,
  Sparkles,
  ArrowRight,
  Clock,
  Target,
  BookOpen,
} from 'lucide-react';
import { PerfilStats, ConquistaItem } from '../types';
import {
  calcularNivelInfo,
  NIVEIS_SISTEMA,
  obterConquistasFormatadas,
  formatarTempoEstudo,
} from '../utils/gamification';

interface GamificacaoModalProps {
  stats: PerfilStats | null;
  onClose: () => void;
  onOpenReviews?: () => void;
}

export const GamificacaoModal: React.FC<GamificacaoModalProps> = ({
  stats,
  onClose,
  onOpenReviews,
}) => {
  const [tab, setTab] = useState<'conquistas' | 'niveis' | 'regras'>('conquistas');
  const [categoriaFiltro, setCategoriaFiltro] = useState<
    'todas' | 'tempo' | 'cards' | 'streak' | 'nivel_outras'
  >('todas');

  const safeStats: PerfilStats = stats || {
    topicosDominados: [],
    topicosComErro: [],
    contagemUsoMensal: 0,
    mesReferencia: '',
    updatedAt: '',
    xp: 0,
    nivel: 1,
    totalCardsRevisados: 0,
    streakDias: 1,
    conquistas: [],
    tempoEstudoMinutos: 0,
    tempoEstudoSegundos: 0,
  };

  const nivelInfo = calcularNivelInfo(safeStats.xp || 0);
  const conquistas = obterConquistasFormatadas(safeStats);
  const totalDesbloqueadas = conquistas.filter((c) => c.desbloqueada).length;

  const conquistasFiltradas = conquistas.filter((c) => {
    if (categoriaFiltro === 'todas') return true;
    if (categoriaFiltro === 'tempo') return c.categoria === 'tempo';
    if (categoriaFiltro === 'cards') return c.categoria === 'cards';
    if (categoriaFiltro === 'streak') return c.categoria === 'streak';
    if (categoriaFiltro === 'nivel_outras')
      return c.categoria === 'nivel' || c.categoria === 'estudo';
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-amber-500/10 via-indigo-500/10 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-indigo-600 text-white flex items-center justify-center shadow-md text-xl">
              {nivelInfo.icone}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-extrabold uppercase tracking-wide">
                  Nível {nivelInfo.nivel}
                </span>
                <span className="text-xs font-semibold text-slate-500 font-mono tabular-nums">
                  {safeStats.xp || 0} XP Total
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                {nivelInfo.titulo}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 px-6 pt-3 gap-2">
          <button
            onClick={() => setTab('conquistas')}
            className={`pb-3 px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              tab === 'conquistas'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>
              Conquistas ({totalDesbloqueadas}/{conquistas.length})
            </span>
          </button>
          <button
            onClick={() => setTab('niveis')}
            className={`pb-3 px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              tab === 'niveis'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Trilha de Níveis</span>
          </button>
          <button
            onClick={() => setTab('regras')}
            className={`pb-3 px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              tab === 'regras'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Como Ganhar XP</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {tab === 'conquistas' && (
            <div className="space-y-4">
              {/* Category Sub-Filters */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={() => setCategoriaFiltro('todas')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    categoriaFiltro === 'todas'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                  }`}
                >
                  Todas ({conquistas.length})
                </button>
                <button
                  onClick={() => setCategoriaFiltro('tempo')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    categoriaFiltro === 'tempo'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  <span>Tempo de Foco</span>
                </button>
                <button
                  onClick={() => setCategoriaFiltro('cards')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    categoriaFiltro === 'cards'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  <span>Flashcards SM-2</span>
                </button>
                <button
                  onClick={() => setCategoriaFiltro('streak')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    categoriaFiltro === 'streak'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                  }`}
                >
                  <Flame className="w-3 h-3 text-rose-500" />
                  <span>Ofensiva</span>
                </button>
                <button
                  onClick={() => setCategoriaFiltro('nivel_outras')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    categoriaFiltro === 'nivel_outras'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                  }`}
                >
                  <Trophy className="w-3 h-3 text-amber-500" />
                  <span>Níveis & Retenção</span>
                </button>
              </div>

              {/* Badges Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {conquistasFiltradas.map((c) => {
                  const eTempo = c.categoria === 'tempo';
                  const percentualProgresso = c.progressoMeta
                    ? Math.min(100, Math.round(((c.progressoAtual || 0) / c.progressoMeta) * 100))
                    : 0;

                  return (
                    <div
                      key={c.id}
                      className={`p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                        c.desbloqueada
                          ? 'bg-amber-500/5 dark:bg-amber-500/10 border-amber-500/30 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-75'
                      }`}
                    >
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 ${
                          c.desbloqueada
                            ? 'bg-amber-100 dark:bg-amber-900/50 border border-amber-300 dark:border-amber-700 shadow-xs'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-400'
                        }`}
                      >
                        {c.desbloqueada ? c.icone : <Lock className="w-4 h-4 text-slate-400" />}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {c.titulo}
                          </h4>
                          <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 whitespace-nowrap font-mono tabular-nums">
                            +{c.xpRecompensa} XP
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                          {c.descricao}
                        </p>

                        {/* Progress Bar for Locked Achievements */}
                        {!c.desbloqueada && c.progressoMeta && c.progressoMeta > 1 && (
                          <div className="pt-1.5 space-y-1">
                            <div className="flex justify-between text-[10px] text-slate-400 font-medium font-mono tabular-nums">
                              <span>Progresso</span>
                              <span>
                                {eTempo
                                  ? `${formatarTempoEstudo(c.progressoAtual || 0)} / ${formatarTempoEstudo(c.progressoMeta)}`
                                  : `${c.progressoAtual || 0} / ${c.progressoMeta}`}
                              </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                                style={{ width: `${percentualProgresso}%` }}
                              />
                            </div>
                          </div>
                        )}

                        {c.desbloqueada && (
                          <div className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold pt-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Conquistado!</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'niveis' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cada nível alcançado desbloqueia novos títulos acadêmicos e reflete sua retenção ativa na repetição espaçada.
              </p>

              <div className="space-y-2.5">
                {NIVEIS_SISTEMA.map((n) => {
                  const alcancado = (safeStats.xp || 0) >= n.xpMinimo;
                  const eAtual = nivelInfo.nivel === n.nivel;

                  return (
                    <div
                      key={n.nivel}
                      className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                        eAtual
                          ? 'bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-transparent border-indigo-500 dark:border-indigo-400 ring-2 ring-indigo-500/20 shadow-xs'
                          : alcancado
                          ? 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800'
                          : 'bg-white dark:bg-slate-900 border-slate-200/70 dark:border-slate-800/70 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xl shrink-0">
                          {n.icone}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              Nível {n.nivel}: {n.titulo}
                            </span>
                            {eAtual && (
                              <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                                Seu Nível Atual
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {n.beneficio}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 font-mono tabular-nums">
                          {n.xpMinimo} XP
                        </span>
                        {n.xpMaximo < 10000 && (
                          <span className="text-[10px] text-slate-400 block font-mono tabular-nums">
                            até {n.xpMaximo} XP
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'regras' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 space-y-2">
                <h4 className="text-xs font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-500" />
                  <span>Filosofia da Gamificação no Estuda.ai</span>
                </h4>
                <p className="text-xs text-indigo-800 dark:text-indigo-300 leading-relaxed">
                  O sistema unificado de experiência recompensa tanto a <strong>retenção ativa</strong> em flashcards quanto o <strong>tempo de estudo focado</strong> acumulado em revisões, simulados e interações com o tutor socrático.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* 1. Tempo de Estudo */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-sky-500" />
                      <span>Tempo de Foco</span>
                    </span>
                    <span className="text-xs font-extrabold text-amber-500 font-mono tabular-nums">
                      +1 XP / min
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Contabilizado automaticamente em revisões SM-2, simulados e interações no tutor socrático.
                  </p>
                </div>

                {/* 2. Revisar Flashcard */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-indigo-500" />
                      <span>Revisar Flashcard</span>
                    </span>
                    <span className="text-xs font-extrabold text-amber-500 font-mono tabular-nums">
                      +15 XP
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Concedido por cada flashcard respondido durante a repetição espaçada SM-2.
                  </p>
                </div>

                {/* 3. Bônus de Acerto */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span>Bônus de Retenção</span>
                    </span>
                    <span className="text-xs font-extrabold text-amber-500 font-mono tabular-nums">
                      +10 XP
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Bônus extra ao classificar a lembrança como "Bom" ou "Fácil" (qualidade ≥ 3).
                  </p>
                </div>

                {/* 4. Frequência Diária */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-rose-500" />
                      <span>Ofensiva Diária</span>
                    </span>
                    <span className="text-xs font-extrabold text-amber-500 font-mono tabular-nums">
                      +30 XP
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Bônus concedido na primeira sessão de estudo registrada em cada novo dia.
                  </p>
                </div>

                {/* 5. Simulado Concluído */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-purple-500" />
                      <span>Simulado com IA</span>
                    </span>
                    <span className="text-xs font-extrabold text-amber-500 font-mono tabular-nums">
                      +50 a 150 XP
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    +50 XP fixos ao concluir o simulado mais +10 XP por questão respondida corretamente.
                  </p>
                </div>

                {/* 6. Concluir Tarefa do Plano */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Target className="w-4 h-4 text-teal-500" />
                      <span>Meta Semanal</span>
                    </span>
                    <span className="text-xs font-extrabold text-amber-500 font-mono tabular-nums">
                      +20 XP
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Ao marcar qualquer bloco ou meta do cronograma semanal como concluída.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Flame className="w-4 h-4 text-rose-500" />
            <span>
              Ofensiva atual: <strong className="font-mono tabular-nums">{safeStats.streakDias || 1} dias</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onOpenReviews && (
              <button
                onClick={() => {
                  onClose();
                  onOpenReviews();
                }}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span>Revisar Cards (+XP)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-colors cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
