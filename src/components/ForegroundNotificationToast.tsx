import React from 'react';
import { Bell, Calendar, Brain, X, ArrowRight, Sparkles } from 'lucide-react';
import { NotificacaoItem } from '../types';

interface ForegroundNotificationToastProps {
  alert: NotificacaoItem | null;
  onClose: () => void;
  onOpenReviews?: () => void;
  onOpenCalendar?: () => void;
}

export const ForegroundNotificationToast: React.FC<ForegroundNotificationToastProps> = ({
  alert,
  onClose,
  onOpenReviews,
  onOpenCalendar,
}) => {
  if (!alert) return null;

  const isExam = alert.tipo === 'prova';
  const isReview = alert.tipo === 'revisao';

  return (
    <div className="fixed top-20 right-4 sm:right-6 z-50 max-w-sm w-full animate-in slide-in-from-top-4 fade-in duration-300">
      <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl shadow-slate-900/10 dark:shadow-black/50 p-4">
        {/* Top accent bar */}
        <div
          className={`absolute top-0 left-0 right-0 h-1.5 ${
            isExam
              ? 'bg-gradient-to-r from-rose-500 to-amber-500'
              : isReview
              ? 'bg-gradient-to-r from-indigo-500 to-violet-500'
              : 'bg-gradient-to-r from-sky-500 to-emerald-500'
          }`}
        />

        <div className="flex items-start gap-3 pt-1">
          {/* Icon */}
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isExam
                ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400'
                : isReview
                ? 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400'
                : 'bg-sky-100 dark:bg-sky-950/80 text-sky-600 dark:text-sky-400'
            }`}
          >
            {isExam ? (
              <Calendar className="w-5 h-5" />
            ) : isReview ? (
              <Brain className="w-5 h-5" />
            ) : (
              <Bell className="w-5 h-5" />
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0 pr-2">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {isExam ? 'Próxima Prova' : isReview ? 'Momento de Revisão' : 'Push Notification'}
              </span>
              <span className="text-[10px] text-slate-400">Agora</span>
            </div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
              {alert.titulo}
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-snug line-clamp-2">
              {alert.mensagem}
            </p>

            {/* Quick Actions */}
            <div className="mt-3 flex items-center gap-2">
              {isReview && onOpenReviews && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenReviews();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <Brain className="w-3.5 h-3.5" />
                  <span>Revisar Agora</span>
                </button>
              )}

              {isExam && onOpenCalendar && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenCalendar();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Ver Prova</span>
                </button>
              )}

              <button
                onClick={onClose}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                Dispensar
              </button>
            </div>
          </div>

          {/* Close button */}
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Fechar alerta"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
