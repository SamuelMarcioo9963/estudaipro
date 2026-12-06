import React, { useState } from 'react';
import {
  X,
  Calendar,
  CheckCircle2,
  ExternalLink,
  AlertCircle,
  Clock,
  ArrowRight,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Prova } from '../types';
import { exportarProvaParaGoogleCalendar } from '../services/googleCalendar';

interface ExportGoogleCalendarModalProps {
  provas: Prova[];
  onClose: () => void;
  onSuccess?: () => void;
}

export const ExportGoogleCalendarModal: React.FC<ExportGoogleCalendarModalProps> = ({
  provas,
  onClose,
  onSuccess,
}) => {
  const { getCalendarAccessToken } = useAuth();
  const [selecionadas, setSelecionadas] = useState<{ [id: string]: boolean }>(() => {
    const initial: { [id: string]: boolean } = {};
    provas.forEach((p) => {
      initial[p.id] = true;
    });
    return initial;
  });

  const [exportando, setExportando] = useState(false);
  const [progresso, setProgresso] = useState<{ atual: number; total: number } | null>(null);
  const [sucesso, setSucesso] = useState(false);
  const [exportadasCount, setExportadasCount] = useState(0);
  const [erro, setErro] = useState<string | null>(null);

  const toggleTodas = () => {
    const todasMarcadas = provas.every((p) => selecionadas[p.id]);
    const newState: { [id: string]: boolean } = {};
    provas.forEach((p) => {
      newState[p.id] = !todasMarcadas;
    });
    setSelecionadas(newState);
  };

  const toggleProva = (id: string) => {
    setSelecionadas((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const provasParaExportar = provas.filter((p) => selecionadas[p.id]);

  const handleExportar = async () => {
    if (provasParaExportar.length === 0) {
      alert('Selecione pelo menos uma prova para exportar.');
      return;
    }

    // Confirmação explícita conforme as diretrizes do Google Workspace Integration
    const confirmou = window.confirm(
      `Deseja exportar ${provasParaExportar.length} data(s) de avaliação para o seu Google Calendar? Os eventos serão adicionados à sua agenda principal com lembretes dos tópicos.`
    );
    if (!confirmou) return;

    try {
      setExportando(true);
      setErro(null);
      setProgresso({ atual: 0, total: provasParaExportar.length });

      // Obter ou renovar o Access Token com o escopo de Calendar
      const token = await getCalendarAccessToken();
      if (!token) {
        throw new Error('Não foi possível obter permissão de acesso ao Google Agenda.');
      }

      let count = 0;
      for (const prova of provasParaExportar) {
        setProgresso({ atual: count + 1, total: provasParaExportar.length });
        await exportarProvaParaGoogleCalendar(token, {
          titulo: prova.titulo,
          data: prova.data,
          disciplinaNome: prova.disciplinaNome,
          topicos: prova.topicos,
        });
        count++;
      }

      setExportadasCount(count);
      setSucesso(true);
      if (onSuccess) {
        onSuccess();
      }
    } catch (err: any) {
      console.error('Erro na exportação para o Google Calendar:', err);
      setErro(
        err.message || 'Ocorreu um erro ao exportar para o Google Calendar. Verifique suas permissões.'
      );
    } finally {
      setExportando(false);
      setProgresso(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-sky-950/80 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                Exportar para o Google Calendar
              </h3>
              <p className="text-xs text-slate-500">
                Sincronize as datas de provas diretamente na sua agenda Google
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={exportando}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {sucesso ? (
          /* Estado de Sucesso */
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto text-2xl">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                Provas Exportadas com Sucesso!
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                {exportadasCount} avaliação(ões) foram adicionadas ao seu Google Calendar com os tópicos de estudo.
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href="https://calendar.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all"
              >
                <span>Abrir Google Calendar</span>
                <ExternalLink className="w-4 h-4" />
              </a>
              <button
                onClick={onClose}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Concluir
              </button>
            </div>
          </div>
        ) : (
          /* Seleção de Provas & Ação */
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Selecione as avaliações ({provasParaExportar.length} de {provas.length}):
              </span>
              <button
                type="button"
                onClick={toggleTodas}
                className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
              >
                {provas.every((p) => selecionadas[p.id]) ? 'Desmarcar todas' : 'Marcar todas'}
              </button>
            </div>

            {/* Lista das Provas com Checkboxes */}
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {provas.map((prova) => {
                const isChecked = !!selecionadas[prova.id];
                return (
                  <label
                    key={prova.id}
                    className={`p-3 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer ${
                      isChecked
                        ? 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800'
                        : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleProva(prova.id)}
                      disabled={exportando}
                      className="mt-1 w-4 h-4 text-indigo-600 rounded-sm focus:ring-indigo-500 cursor-pointer"
                    />

                    <div className="min-w-0 space-y-0.5 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                          {prova.titulo}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1 shrink-0">
                          <Clock className="w-3 h-3" />
                          <span>{new Date(prova.data + 'T00:00:00').toLocaleDateString('pt-BR')}</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span
                          className="w-2 h-2 rounded-full inline-block shrink-0"
                          style={{ backgroundColor: prova.disciplinaCor || '#4f46e5' }}
                        />
                        <span className="truncate">{prova.disciplinaNome}</span>
                      </div>

                      {prova.topicos && prova.topicos.length > 0 && (
                        <p className="text-[10px] text-slate-400 truncate">
                          Tópicos: {prova.topicos.join(', ')}
                        </p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>

            {/* Alerta de erro */}
            {erro && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="leading-tight">{erro}</span>
              </div>
            )}

            {/* Status do Progresso */}
            {progresso && (
              <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-xs flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-sky-600 border-t-transparent rounded-full animate-spin shrink-0" />
                <span>
                  Exportando para o Google Calendar ({progresso.atual} de {progresso.total})...
                </span>
              </div>
            )}

            {/* Ações */}
            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={exportando}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleExportar}
                disabled={exportando || provasParaExportar.length === 0}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/30 transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                <span>
                  {exportando
                    ? 'Exportando...'
                    : `Exportar ${provasParaExportar.length} Avaliações`}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
