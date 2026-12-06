import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  Calendar,
  Brain,
  Check,
  CheckCheck,
  Trash2,
  Sparkles,
  ExternalLink,
  ShieldAlert,
  ChevronRight,
  Settings,
} from 'lucide-react';
import { useNotifications } from '../contexts/NotificationContext';
import { NotificacaoItem } from '../types';

interface NotificationBellProps {
  onOpenReviews?: () => void;
  onOpenCalendar?: () => void;
  onOpenSettings?: () => void;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  onOpenReviews,
  onOpenCalendar,
  onOpenSettings,
}) => {
  const {
    permission,
    unreadCount,
    notificacoes,
    marcarComoLida,
    marcarTodasComoLidas,
    limparNotificacoes,
    testarNotificacao,
    requestPushPermission,
  } = useNotifications();

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fechar dropdown ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formatDataRelativa = (isoDate: string) => {
    try {
      const data = new Date(isoDate);
      const agora = new Date();
      const diffMs = agora.getTime() - data.getTime();
      const diffMin = Math.floor(diffMs / (1000 * 60));
      const diffHoras = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDias = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffMin < 2) return 'Agora';
      if (diffMin < 60) return `Há ${diffMin} min`;
      if (diffHoras < 24) return `Há ${diffHoras} h`;
      if (diffDias === 1) return 'Ontem';
      return `Há ${diffDias} dias`;
    } catch {
      return '';
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Botão de Sino com Badge */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        title="Notificações e Alertas"
        aria-label="Abrir central de notificações"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-600 text-white text-[10px] font-bold shadow-xs animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Top Header */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                  Alertas de Estudos
                </h3>
                <p className="text-[10px] text-slate-400">
                  {unreadCount === 0 ? 'Tudo em dia' : `${unreadCount} não lida${unreadCount > 1 ? 's' : ''}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={marcarTodasComoLidas}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs transition-colors"
                  title="Marcar todas como lidas"
                >
                  <CheckCheck className="w-4 h-4" />
                </button>
              )}
              {notificacoes.length > 0 && (
                <button
                  onClick={limparNotificacoes}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs transition-colors"
                  title="Limpar histórico"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* FCM Status Banner */}
          <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800 text-xs flex items-center justify-between gap-2">
            {permission === 'granted' ? (
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span className="font-semibold text-[11px]">Notificações Push FCM Ativas</span>
              </div>
            ) : (
              <div className="flex items-center justify-between w-full">
                <span className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                  Push desativado no navegador
                </span>
                <button
                  onClick={async () => {
                    await requestPushPermission();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold shadow-xs cursor-pointer"
                >
                  Ativar
                </button>
              </div>
            )}

            {onOpenSettings && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenSettings();
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                title="Configurar Notificações"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Notifications List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
            {notificacoes.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                  <Bell className="w-6 h-6 opacity-40" />
                </div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Nenhum alerta no momento
                </p>
                <p className="text-[11px] text-slate-400 max-w-[220px] mx-auto">
                  Você receberá notificações push quando tiver provas próximas ou revisões de flashcards pendentes.
                </p>
              </div>
            ) : (
              notificacoes.map((item) => {
                const isExam = item.tipo === 'prova';
                const isReview = item.tipo === 'revisao';

                return (
                  <div
                    key={item.id}
                    className={`p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex items-start gap-3 ${
                      !item.lida ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
                    }`}
                  >
                    {/* Icon */}
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs ${
                        isExam
                          ? 'bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400'
                          : isReview
                          ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isExam ? (
                        <Calendar className="w-4 h-4" />
                      ) : isReview ? (
                        <Brain className="w-4 h-4" />
                      ) : (
                        <Bell className="w-4 h-4" />
                      )}
                    </div>

                    {/* Body */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <h4
                          className={`text-xs font-bold truncate ${
                            !item.lida
                              ? 'text-slate-900 dark:text-white'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {item.titulo}
                        </h4>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatDataRelativa(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                        {item.mensagem}
                      </p>

                      {/* Action buttons inside item */}
                      <div className="mt-2 flex items-center gap-2">
                        {isReview && onOpenReviews && (
                          <button
                            onClick={() => {
                              marcarComoLida(item.id);
                              setIsOpen(false);
                              onOpenReviews();
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                          >
                            <span>Revisar cards</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        )}

                        {isExam && onOpenCalendar && (
                          <button
                            onClick={() => {
                              marcarComoLida(item.id);
                              setIsOpen(false);
                              onOpenCalendar();
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline"
                          >
                            <span>Ver prova</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        )}

                        {!item.lida && (
                          <button
                            onClick={() => marcarComoLida(item.id)}
                            className="text-[10px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                          >
                            Marcar lida
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick test actions footer */}
          <div className="p-3 bg-slate-50/80 dark:bg-slate-800/70 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-[10px] font-medium text-slate-400">Testar Push:</span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => testarNotificacao('prova')}
                className="px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/80 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-[10px] font-semibold transition-colors cursor-pointer"
              >
                Simular Prova
              </button>
              <button
                onClick={() => testarNotificacao('revisao')}
                className="px-2 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/80 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold transition-colors cursor-pointer"
              >
                Simular Revisão
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
