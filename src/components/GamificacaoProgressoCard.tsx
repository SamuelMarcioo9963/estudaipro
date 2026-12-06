import React, { useState } from 'react';
import {
  Trophy,
  Zap,
  Flame,
  Award,
  ChevronRight,
  Sparkles,
  Layers,
  Clock,
  TrendingUp,
  CheckCircle2,
} from 'lucide-react';
import { PerfilStats } from '../types';
import {
  calcularNivelInfo,
  obterConquistasFormatadas,
  formatarTempoEstudo,
} from '../utils/gamification';
import { GamificacaoModal } from './GamificacaoModal';

interface GamificacaoProgressoCardProps {
  stats: PerfilStats | null;
  onOpenReviews?: () => void;
}

export const GamificacaoProgressoCard: React.FC<GamificacaoProgressoCardProps> = ({
  stats,
  onOpenReviews,
}) => {
  const [modalAberta, setModalAberta] = useState(false);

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

  const tempoMinutos =
    safeStats.tempoEstudoMinutos || Math.floor((safeStats.tempoEstudoSegundos || 0) / 60);

  const nivelInfo = calcularNivelInfo(safeStats.xp || 0);
  const conquistas = obterConquistasFormatadas(safeStats);
  const conquistasDesbloqueadas = conquistas.filter((c) => c.desbloqueada);
  const xpFaltante = Math.max(0, nivelInfo.xpNecessarioNoNivel - nivelInfo.xpAtualNoNivel);

  const hoje = new Date().toISOString().split('T')[0];
  const estudouHoje = safeStats.ultimoDiaEstudo === hoje;

  // Últimas 3 badges conquistadas para preview
  const ultimasBadges = conquistasDesbloqueadas.slice(-3);

  return (
    <>
      <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 relative overflow-hidden transition-all">
        {/* Subtle decorative glow in top right */}
        <div className="absolute -top-12 -right-12 w-52 h-52 bg-gradient-to-br from-amber-400/10 via-indigo-500/10 to-transparent rounded-full blur-2xl pointer-events-none" />

        {/* Top Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-400 via-orange-400 to-indigo-600 p-0.5 shadow-md shadow-orange-500/15 shrink-0">
              <div className="w-full h-full rounded-[14px] bg-white dark:bg-slate-900 flex items-center justify-center text-2xl">
                {nivelInfo.icone}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-black uppercase tracking-wider border border-amber-500/25">
                  NÍVEL {nivelInfo.nivel}
                </span>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {safeStats.xp || 0} XP Acumulados
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white mt-0.5 tracking-tight">
                {nivelInfo.titulo}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setModalAberta(true)}
              className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Award className="w-4 h-4 text-amber-500" />
              <span>Conquistas ({conquistasDesbloqueadas.length}/{conquistas.length})</span>
            </button>

            {onOpenReviews && (
              <button
                onClick={onOpenReviews}
                className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/25 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center gap-1.5 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5 fill-white" />
                <span>Revisar (+XP)</span>
              </button>
            )}
          </div>
        </div>

        {/* Level Progress Bar Section */}
        <div className="space-y-2 relative z-10">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-slate-900 dark:text-white">
                Progresso para Nível {nivelInfo.nivel + 1}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-extrabold text-[11px] font-mono tabular-nums">
                {nivelInfo.porcentagem}%
              </span>
            </div>

            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              <span className="text-indigo-600 dark:text-indigo-400 font-extrabold">
                {nivelInfo.xpAtualNoNivel}
              </span>{' '}
              / {nivelInfo.xpNecessarioNoNivel} XP
            </div>
          </div>

          {/* Progress track */}
          <div className="w-full h-3.5 rounded-full bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700/80 shadow-inner overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-indigo-600 shadow-sm transition-all duration-700 ease-out"
              style={{ width: `${Math.max(4, nivelInfo.porcentagem)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
            <span>
              {xpFaltante === 0
                ? 'Nível máximo atingido!'
                : `Faltam ${xpFaltante} XP para avançar de nível`}
            </span>
            <span className="italic hidden sm:inline text-slate-400">
              {nivelInfo.beneficio}
            </span>
          </div>
        </div>

        {/* 4 Metrics Grid: Tempo, Cards SM-2, Ofensiva, Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 relative z-10">
          {/* 1. Tempo de Estudo Acumulado */}
          <div className="p-3.5 rounded-2xl bg-sky-500/5 dark:bg-sky-500/10 border border-sky-500/20 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-bold text-sky-600 dark:text-sky-400">
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-sky-500" />
                <span>Tempo de Estudo</span>
              </span>
            </div>
            <div className="mt-2">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums">
                {formatarTempoEstudo(tempoMinutos)}
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                tempo acumulado em foco
              </p>
            </div>
          </div>

          {/* 2. Flashcards Revisados */}
          <div className="p-3.5 rounded-2xl bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-500/20 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-bold text-indigo-600 dark:text-indigo-400">
              <span className="flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-500" />
                <span>Cards SM-2</span>
              </span>
            </div>
            <div className="mt-2">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums">
                {safeStats.totalCardsRevisados || 0}
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                flashcards revisados
              </p>
            </div>
          </div>

          {/* 3. Ofensiva de Frequência */}
          <div className="p-3.5 rounded-2xl bg-rose-500/5 dark:bg-rose-500/10 border border-rose-500/20 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-bold text-rose-600 dark:text-rose-400">
              <span className="flex items-center gap-1.5">
                <Flame className="w-4 h-4 fill-rose-500" />
                <span>Ofensiva</span>
              </span>
              {estudouHoje ? (
                <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-rose-500/20 text-rose-700 dark:text-rose-300 font-extrabold">
                  Hoje! ✓
                </span>
              ) : (
                <span className="text-[10px] text-rose-500 animate-pulse">
                  Pendente
                </span>
              )}
            </div>
            <div className="mt-2">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums">
                {safeStats.streakDias || 1}{' '}
                <span className="text-xs font-bold text-slate-500 font-sans">
                  {safeStats.streakDias === 1 ? 'dia' : 'dias'}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                {estudouHoje
                  ? 'Frequência de hoje garantida (+30 XP)'
                  : 'Revise hoje para manter a sequência'}
              </p>
            </div>
          </div>

          {/* 4. Conquistas Concluídas */}
          <div className="p-3.5 rounded-2xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
              <span className="flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-500" />
                <span>Badges</span>
              </span>
              <button
                onClick={() => setModalAberta(true)}
                className="text-[10px] text-amber-600 hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                Ver todas
              </button>
            </div>
            <div className="mt-2">
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums">
                {conquistasDesbloqueadas.length}{' '}
                <span className="text-xs font-bold text-slate-500 font-sans">
                  / {conquistas.length}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                conquistas ativas
              </p>
            </div>
          </div>
        </div>

        {/* Unlocked Badges Quick Strip */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {conquistasDesbloqueadas.length === 0
                ? 'Complete revisões e estude diariamente para liberar suas primeiras badges acadêmicas!'
                : 'Conquistas Recentes:'}
            </span>
          </div>

          {ultimasBadges.length > 0 ? (
            <div className="flex items-center gap-2 flex-wrap">
              {ultimasBadges.map((badge) => (
                <div
                  key={badge.id}
                  title={`${badge.titulo}: ${badge.descricao}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700/60 font-medium text-[11px]"
                >
                  <span>{badge.icone}</span>
                  <span className="truncate max-w-[120px]">{badge.titulo}</span>
                </div>
              ))}
              <button
                onClick={() => setModalAberta(true)}
                className="text-indigo-600 dark:text-indigo-400 hover:underline font-bold text-[11px] cursor-pointer"
              >
                +{conquistasDesbloqueadas.length - ultimasBadges.length > 0 ? `${conquistasDesbloqueadas.length - ultimasBadges.length} mais` : 'detalhes'}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setModalAberta(true)}
              className="text-indigo-600 dark:text-indigo-400 hover:underline font-bold text-[11px] cursor-pointer"
            >
              Explorar todas as {conquistas.length} conquistas →
            </button>
          )}
        </div>
      </div>

      {/* Gamification Details & Roadmap Modal */}
      {modalAberta && (
        <GamificacaoModal
          stats={safeStats}
          onClose={() => setModalAberta(false)}
          onOpenReviews={onOpenReviews}
        />
      )}
    </>
  );
};
