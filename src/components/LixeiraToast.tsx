import React from 'react';
import { useLixeira } from '../contexts/LixeiraContext';
import { Trash2, RotateCcw, X } from 'lucide-react';

export const LixeiraToast: React.FC = () => {
  const { toastDesfazer, desfazerUltimaExclusao, fecharToastDesfazer } = useLixeira();

  if (!toastDesfazer) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-5 duration-300 max-w-sm w-full">
      <div className="p-4 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white shadow-2xl border border-slate-700/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
            <Trash2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">
              Item movido para a lixeira
            </p>
            <p className="text-[11px] text-slate-300 truncate">
              {toastDesfazer.nome}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={desfazerUltimaExclusao}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Desfazer ({toastDesfazer.contagemRegressiva}s)</span>
          </button>
          <button
            onClick={fecharToastDesfazer}
            className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Fechar aviso"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
