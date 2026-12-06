import React from 'react';

interface PublicFooterProps {
  onOpenPage: (page: 'sobre' | 'contato' | 'termos' | 'privacidade') => void;
  className?: string;
}

export const PublicFooter: React.FC<PublicFooterProps> = ({ onOpenPage, className = '' }) => {
  return (
    <footer className={`border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-950/60 backdrop-blur-sm py-6 text-xs text-slate-500 dark:text-slate-400 transition-colors ${className}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Estuda.ai</span>
          <span>•</span>
          <span>Assistente Universitário com IA</span>
        </div>

        {/* Links obrigatórios em todas as páginas */}
        <nav className="flex flex-wrap items-center justify-center gap-6 text-slate-600 dark:text-slate-400 font-medium">
          <button
            onClick={() => onOpenPage('sobre')}
            className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors cursor-pointer"
          >
            Sobre
          </button>
          <button
            onClick={() => onOpenPage('contato')}
            className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors cursor-pointer"
          >
            Contato
          </button>
          <button
            onClick={() => onOpenPage('termos')}
            className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors cursor-pointer"
          >
            Termos de uso
          </button>
          <button
            onClick={() => onOpenPage('privacidade')}
            className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors cursor-pointer"
          >
            Política de privacidade
          </button>
        </nav>

        <div className="text-[11px] text-slate-400 dark:text-slate-500">
          Privacidade & Segurança • LGPD
        </div>
      </div>
    </footer>
  );
};
