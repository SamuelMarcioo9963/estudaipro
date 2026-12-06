import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  RotateCw,
  CheckCircle,
  HelpCircle,
  Sparkles,
  Flame,
  ArrowRight,
  BookOpen,
  Award,
  Zap,
  Clock,
  WifiOff,
  Wifi,
} from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { Flashcard } from '../types';
import { calcularSM2 } from '../utils/sm2';
import { calcularNivelInfo, formatarTempoEstudo } from '../utils/gamification';
import {
  updateOfflineCardReview,
  queuePendingReview,
  useOnlineStatus,
} from '../utils/offlineStorage';

interface FlashcardReviewModalProps {
  cards: Flashcard[];
  onClose: () => void;
  onCardReviewed?: (updatedCard: Flashcard) => void;
}

export const FlashcardReviewModal: React.FC<FlashcardReviewModalProps> = ({
  cards,
  onClose,
  onCardReviewed,
}) => {
  const { user, stats, registrarRevisaoCard, adicionarTempoEstudo } = useAuth();
  const { isOffline } = useOnlineStatus();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [sessionCards, setSessionCards] = useState<Flashcard[]>(cards);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [conquistasSessao, setConquistasSessao] = useState<string[]>([]);
  const [subiuNivelSessao, setSubiuNivelSessao] = useState(false);
  const [novoNivelSessao, setNovoNivelSessao] = useState<number | null>(null);
  const [ultimoFeedbackXp, setUltimoFeedbackXp] = useState<string | null>(null);

  // Cronômetro ativo da sessão
  const [segundosDecorridos, setSegundosDecorridos] = useState(0);
  const tempoSalvoRef = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setSegundosDecorridos((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Salvar tempo de estudo focado ao finalizar ou fechar
  const finalizarESalvarTempo = () => {
    if (!tempoSalvoRef.current && segundosDecorridos > 0 && adicionarTempoEstudo) {
      tempoSalvoRef.current = true;
      adicionarTempoEstudo(segundosDecorridos, 'Revisão de flashcards');
    }
  };

  const handleFecharModal = () => {
    finalizarESalvarTempo();
    onClose();
  };

  const nivelInfo = calcularNivelInfo(stats?.xp || 0);

  // Garantir que ao concluir a sessão o tempo acumulado seja salvo
  const isFinished = sessionCards.length === 0 || currentIndex >= sessionCards.length;
  useEffect(() => {
    if (isFinished) {
      finalizarESalvarTempo();
    }
  }, [isFinished]);

  if (isFinished) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
        <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-8 text-center border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-400 via-emerald-400 to-indigo-500 p-1 mx-auto shadow-lg shadow-indigo-500/20">
            <div className="w-full h-full rounded-[22px] bg-white dark:bg-slate-900 flex items-center justify-center text-3xl">
              {subiuNivelSessao ? '👑' : '🎉'}
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {subiuNivelSessao ? 'Parabéns! Subiu de Nível!' : 'Sessão Concluída!'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Você revisou <strong>{reviewedCount} flashcards</strong> hoje com o algoritmo de repetição espaçada SM-2.
            </p>
          </div>

          {/* Offline Sync Banner */}
          {isOffline && (
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2 text-left">
              <WifiOff className="w-4 h-4 shrink-0 text-amber-500" />
              <span>
                Revisão finalizada em <strong>Modo Offline</strong>. Seu progresso SM-2 e XP foram salvos localmente e serão sincronizados automaticamente ao reconectar.
              </span>
            </div>
          )}

          {/* Gamification Session Rewards */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-center gap-1 text-amber-500 font-extrabold text-base">
                  <Zap className="w-3.5 h-3.5 fill-amber-500" />
                  <span className="font-mono tabular-nums">+{sessionXp}</span>
                </div>
                <div className="text-[10px] text-slate-400 font-medium mt-0.5">XP Ganho</div>
              </div>

              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-center gap-1 text-indigo-500 font-extrabold text-base">
                  <Clock className="w-3.5 h-3.5 text-indigo-500" />
                  <span className="font-mono tabular-nums">
                    {formatarTempoEstudo(Math.max(1, Math.round(segundosDecorridos / 60)))}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 font-medium mt-0.5">Tempo Foco</div>
              </div>

              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-center gap-1 text-rose-500 font-extrabold text-base">
                  <Flame className="w-3.5 h-3.5 fill-rose-500" />
                  <span className="font-mono tabular-nums">{stats?.streakDias || 1}d</span>
                </div>
                <div className="text-[10px] text-slate-400 font-medium mt-0.5">Ofensiva</div>
              </div>
            </div>

            {/* Level Mini Progress Bar */}
            <div className="space-y-1.5 text-left pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <span>{nivelInfo.icone}</span>
                  <span>Nível {nivelInfo.nivel}: {nivelInfo.titulo}</span>
                </span>
                <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 font-mono tabular-nums">
                  {nivelInfo.porcentagem}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                  style={{ width: `${nivelInfo.porcentagem}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-400 text-right font-mono tabular-nums">
                {nivelInfo.xpAtualNoNivel} / {nivelInfo.xpNecessarioNoNivel} XP para Nível {nivelInfo.nivel + 1}
              </p>
            </div>

            {conquistasSessao.length > 0 && (
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-left">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                  <Award className="w-3.5 h-3.5" />
                  <span>Novas Conquistas Desbloqueadas:</span>
                </div>
                <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-1">
                  {conquistasSessao.join(', ')}
                </p>
              </div>
            )}
          </div>

          <button
            onClick={handleFecharModal}
            className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
          >
            Voltar ao Painel
          </button>
        </div>
      </div>
    );
  }

  const currentCard = sessionCards[currentIndex];

  const handleRate = async (qualidade: number) => {
    if (!user) return;

    // Calculate new SM-2 schedule
    const sm2Result = calcularSM2({
      repeticoes: currentCard.repeticoes || 0,
      intervalo: currentCard.intervalo || 0,
      facilidade: currentCard.facilidade || 2.5,
      qualidade,
    });

    const updatedCard: Flashcard = {
      ...currentCard,
      repeticoes: sm2Result.repeticoes,
      intervalo: sm2Result.intervalo,
      facilidade: sm2Result.facilidade,
      proximaRevisao: sm2Result.proximaRevisao,
    };

    // 1. Salvar no cache offline local imediatamente
    updateOfflineCardReview(user.uid, currentCard.id, updatedCard);
    if (isOffline) {
      queuePendingReview(user.uid, {
        id: currentCard.id,
        disciplinaId: currentCard.disciplinaId,
        repeticoes: sm2Result.repeticoes,
        intervalo: sm2Result.intervalo,
        facilidade: sm2Result.facilidade,
        proximaRevisao: sm2Result.proximaRevisao,
        qualidade,
        topico: currentCard.topico,
        timestamp: Date.now(),
      });
    }

    // 2. Persistir no Firestore (com suporte nativo a IndexedDB offline)
    try {
      const cardRef = doc(
        db,
        'users',
        user.uid,
        'disciplinas',
        currentCard.disciplinaId,
        'cards',
        currentCard.id
      );
      await updateDoc(cardRef, {
        repeticoes: sm2Result.repeticoes,
        intervalo: sm2Result.intervalo,
        facilidade: sm2Result.facilidade,
        proximaRevisao: sm2Result.proximaRevisao,
      });
    } catch (error) {
      console.warn('[Review SM-2] Escrita no Firestore armazenada em cache IndexedDB local:', error);
    }

    // 3. Atualizar gamificação (XP, nível e conquistas)
    try {
      const gamificacaoRes = await registrarRevisaoCard(qualidade, currentCard.topico);
      setSessionXp((prev) => prev + gamificacaoRes.xpGanha);
      setUltimoFeedbackXp(`+${gamificacaoRes.xpGanha} XP`);

      if (gamificacaoRes.subiuNivel) {
        setSubiuNivelSessao(true);
        setNovoNivelSessao(gamificacaoRes.novoNivel);
      }

      if (gamificacaoRes.novasConquistas.length > 0) {
        setConquistasSessao((prev) => [...prev, ...gamificacaoRes.novasConquistas]);
      }
    } catch (gamError) {
      console.warn('[Review SM-2] Gamificação calculada em modo offline:', gamError);
      setSessionXp((prev) => prev + 15);
      setUltimoFeedbackXp('+15 XP');
    }

    if (onCardReviewed) {
      onCardReviewed(updatedCard);
    }

    setReviewedCount((prev) => prev + 1);
    setShowAnswer(false);
    setCurrentIndex((prev) => prev + 1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-bold flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>Card {currentIndex + 1} de {sessionCards.length}</span>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-bold flex items-center gap-1 font-mono tabular-nums">
              <Zap className="w-3 h-3 text-indigo-500 fill-indigo-500" />
              <span>+{sessionXp} XP</span>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono tabular-nums flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-slate-500" />
              <span>
                {String(Math.floor(segundosDecorridos / 60)).padStart(2, '0')}:
                {String(segundosDecorridos % 60).padStart(2, '0')}
              </span>
            </div>
            {isOffline && (
              <div
                title="Modo Offline: Flashcards e respostas salvos localmente"
                className="px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[11px] font-bold flex items-center gap-1"
              >
                <WifiOff className="w-3 h-3 text-emerald-500" />
                <span className="hidden sm:inline">Offline Ativo</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {ultimoFeedbackXp && (
              <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 animate-bounce">
                {ultimoFeedbackXp}
              </span>
            )}
            <button
              onClick={handleFecharModal}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Flashcard Area */}
        <div
          onClick={() => setShowAnswer(!showAnswer)}
          className={`min-h-[220px] p-6 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
            showAnswer
              ? 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800/80'
              : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              <span>{showAnswer ? 'Resposta' : 'Pergunta'}</span>
              <span className="flex items-center gap-1 text-slate-400">
                <RotateCw className="w-3 h-3" />
                <span>Clique para virar</span>
              </span>
            </div>

            <div className="text-base sm:text-lg font-medium text-slate-900 dark:text-white leading-relaxed">
              {showAnswer ? currentCard.resposta : currentCard.pergunta}
            </div>
          </div>

          {currentCard.origem && (
            <div className="pt-3 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <BookOpen className="w-3 h-3" />
              <span>Fonte: {currentCard.origem}</span>
            </div>
          )}
        </div>

        {/* Action Controls */}
        {!showAnswer ? (
          <button
            onClick={() => setShowAnswer(true)}
            className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <RotateCw className="w-4 h-4" />
            <span>Mostrar Resposta</span>
          </button>
        ) : (
          <div className="space-y-3">
            <div className="text-center text-xs text-slate-500 font-medium">
              Como foi a recordação deste conceito?
            </div>

            <div className="grid grid-cols-4 gap-2">
              <button
                onClick={() => handleRate(1)}
                className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors text-center"
              >
                <div className="font-bold text-xs">Errei</div>
                <div className="text-[10px] text-rose-500 mt-0.5">1 dia</div>
              </button>

              <button
                onClick={() => handleRate(2)}
                className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors text-center"
              >
                <div className="font-bold text-xs">Difícil</div>
                <div className="text-[10px] text-amber-500 mt-0.5">1-2 dias</div>
              </button>

              <button
                onClick={() => handleRate(4)}
                className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors text-center"
              >
                <div className="font-bold text-xs">Bom</div>
                <div className="text-[10px] text-sky-500 mt-0.5">4-6 dias</div>
              </button>

              <button
                onClick={() => handleRate(5)}
                className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors text-center"
              >
                <div className="font-bold text-xs">Fácil</div>
                <div className="text-[10px] text-emerald-500 mt-0.5">&gt; 6 dias</div>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
