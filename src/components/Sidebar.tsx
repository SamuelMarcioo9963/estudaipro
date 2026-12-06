import React, { useState } from 'react';
import {
  LayoutDashboard,
  Bot,
  Compass,
  Search,
  Calendar,
  Settings,
  GraduationCap,
  Moon,
  Sun,
  LogOut,
  X,
  Menu,
  Sparkles,
  History,
  Trophy,
  Zap,
  Flame,
  ChevronRight,
  TrendingUp,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLixeira } from '../contexts/LixeiraContext';
import { calcularNivelInfo } from '../utils/gamification';
import { GamificacaoModal } from './GamificacaoModal';

export type AppNavView =
  | 'dashboard'
  | 'central_ias'
  | 'cursos'
  | 'pesquisa_cientifica'
  | 'desempenho'
  | 'calendar'
  | 'historico'
  | 'lixeira'
  | 'settings'
  | 'disciplina';

interface SidebarProps {
  currentView: AppNavView;
  onNavigate: (view: AppNavView) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onNavigate,
  isDarkMode,
  onToggleDarkMode,
  isOpenMobile,
  onCloseMobile,
}) => {
  const { user, profile, stats, logout } = useAuth();
  const { itensLixeira } = useLixeira();
  const [showGamificacaoModal, setShowGamificacaoModal] = useState(false);

  const safeXp = stats?.xp || 0;
  const nivelInfo = calcularNivelInfo(safeXp);

  const navItems: {
    id: AppNavView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[] = [
    { id: 'dashboard', label: 'Painel', icon: LayoutDashboard },
    { id: 'central_ias', label: 'Central de IAs', icon: Bot },
    { id: 'cursos', label: 'Cursos', icon: Compass },
    { id: 'pesquisa_cientifica', label: 'Pesquisa científica', icon: Search },
    { id: 'desempenho', label: 'Meu desempenho', icon: TrendingUp },
    { id: 'calendar', label: 'Calendário', icon: Calendar },
    { id: 'historico', label: 'Histórico', icon: History },
    {
      id: 'lixeira',
      label: 'Lixeira',
      icon: Trash2,
      badge: itensLixeira.length > 0 ? String(itensLixeira.length) : undefined,
    },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  const handleItemClick = (id: AppNavView) => {
    onNavigate(id);
    onCloseMobile();
  };

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const displayName = profile?.nome || user?.displayName || 'Estudante';
  const displayCurso = profile?.curso || 'Graduação';

  return (
    <>
      {/* Backdrop overlay for mobile drawer */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 h-screen w-64 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800/80 flex flex-col justify-between transition-transform duration-200 ease-in-out shrink-0 select-none ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Top: Logo & Close (on mobile) + Navigation & XP Progress Card */}
        <div className="flex-1 flex flex-col justify-between overflow-y-auto min-h-0">
          <div>
            <div className="h-16 px-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
            <button
              onClick={() => handleItemClick('dashboard')}
              className="flex items-center gap-2.5 text-left group focus:outline-none cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-purple-600 flex items-center justify-center text-white shadow-md shadow-purple-600/30 group-hover:scale-105 transition-transform">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <span className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                  Estuda<span className="text-purple-600 dark:text-purple-400">.ai</span>
                </span>
                <p className="text-[10px] text-slate-400 leading-none">Assistente Universitário</p>
              </div>
            </button>

            <button
              onClick={onCloseMobile}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 md:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                currentView === item.id || (item.id === 'dashboard' && currentView === 'disciplina');

              return (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && !isActive && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 font-medium">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
          </div>

          {/* Card de Progresso de XP e Níveis (Gamificação das Revisões de Flashcards) */}
          <div className="px-3 pb-3 pt-1">
            <div
              onClick={() => setShowGamificacaoModal(true)}
              className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-500/10 via-indigo-500/10 to-transparent dark:from-purple-950/40 dark:via-indigo-950/30 dark:to-slate-900/40 border border-purple-200/80 dark:border-purple-800/60 hover:border-purple-400 dark:hover:border-purple-600 transition-all cursor-pointer group shadow-2xs"
              title="Clique para ver detalhes do seu nível, conquistas e evolução de XP"
            >
              {/* Top: Ícone do Nível, Badge e Título */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-800 flex items-center justify-center text-base shadow-xs shrink-0 group-hover:scale-105 transition-transform">
                    {nivelInfo.icone}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 dark:text-purple-300 px-1.5 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950/80 leading-none">
                        Nv. {nivelInfo.nivel}
                      </span>
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {nivelInfo.titulo}
                      </span>
                    </div>
                  </div>
                </div>
                <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0 group-hover:rotate-12 transition-transform" />
              </div>

              {/* Barra de Progresso e Métricas de XP */}
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center justify-between text-[11px] leading-none">
                  <span className="font-extrabold text-purple-600 dark:text-purple-400 flex items-center gap-1">
                    <Zap className="w-3 h-3 fill-purple-600 dark:fill-purple-400" />
                    <span>{safeXp} XP</span>
                  </span>
                  <span className="font-bold text-slate-600 dark:text-slate-300">
                    {nivelInfo.porcentagem}%
                  </span>
                </div>

                {/* Barra de progresso animada */}
                <div className="w-full h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-500 via-indigo-500 to-pink-500 transition-all duration-500 shadow-xs"
                    style={{ width: `${nivelInfo.porcentagem}%` }}
                  />
                </div>

                {/* Subtítulo: XP restante + Ofensiva diária */}
                <div className="flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                  <span className="truncate">
                    {nivelInfo.xpAtualNoNivel}/{nivelInfo.xpNecessarioNoNivel} XP p/ Nv. {nivelInfo.nivel + 1}
                  </span>
                  <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold shrink-0">
                    <Flame className="w-3 h-3 fill-amber-500" />
                    <span>{stats?.streakDias || 1}d</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Rodapé do Menu: Seletor de Tema, Nome e Foto do Aluno, Botão Sair */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 space-y-3 bg-slate-50/50 dark:bg-slate-950/50">
          {/* Seletor de tema */}
          <button
            onClick={onToggleDarkMode}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              {isDarkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-purple-600" />
              )}
              <span>{isDarkMode ? 'Tema Claro' : 'Tema Escuro'}</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 uppercase">
              {isDarkMode ? 'Dark' : 'Light'}
            </span>
          </button>

          {/* Nome e Foto do Aluno + Botão Sair */}
          <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between gap-2">
            <div
              onClick={() => handleItemClick('settings')}
              className="flex items-center gap-2.5 min-w-0 flex-1 p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer text-left"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={displayName}
                  className="w-9 h-9 rounded-xl object-cover ring-2 ring-purple-600/40 shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-purple-600/20 text-purple-600 dark:text-purple-300 font-bold text-xs flex items-center justify-center shrink-0 border border-purple-500/30">
                  {getInitials(displayName)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {displayName}
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  {displayCurso}
                </p>
              </div>
            </div>

            {/* Botão Sair */}
            <button
              onClick={() => logout()}
              title="Sair da conta"
              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Modal de Gamificação com Níveis, Conquistas e Tabela de XP */}
      {showGamificacaoModal && (
        <GamificacaoModal
          stats={stats}
          onClose={() => setShowGamificacaoModal(false)}
        />
      )}
    </>
  );
};
