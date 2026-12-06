import {
  GraduationCap,
  Calendar,
  LayoutDashboard,
  Settings,
  LogOut,
  Moon,
  Sun,
  Sparkles,
  BookOpen,
  Flame,
  WifiOff,
  Compass,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { NotificationBell } from './NotificationBell';
import { useOnlineStatus } from '../utils/offlineStorage';

interface NavbarProps {
  currentView: 'dashboard' | 'calendar' | 'cursos' | 'settings' | 'disciplina';
  onNavigate: (view: 'dashboard' | 'calendar' | 'cursos' | 'settings') => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenReviews?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  isDarkMode,
  onToggleDarkMode,
  onOpenReviews,
}) => {
  const { user, profile, stats, logout } = useAuth();
  const { isOffline } = useOnlineStatus();
  const usageCount = stats?.contagemUsoMensal || 0;
  const usagePercent = Math.min(100, Math.round((usageCount / 100) * 100));

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-6">
          <button
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2.5 text-left group focus:outline-none"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-600 bg-clip-text text-transparent">
                  Estuda.ai
                </span>
                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  Uni BR
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                Assistente Universitário com IA
              </p>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            <button
              onClick={() => onNavigate('dashboard')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                currentView === 'dashboard'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Painel
            </button>

            <button
              onClick={() => onNavigate('calendar')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                currentView === 'calendar'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <Calendar className="w-4 h-4" />
              Provas & Calendário
            </button>

            <button
              onClick={() => onNavigate('cursos')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                currentView === 'cursos'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <Compass className="w-4 h-4" />
              Cursos
            </button>

            <button
              onClick={() => onNavigate('settings')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                currentView === 'settings'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <Settings className="w-4 h-4" />
              Configurações
            </button>
          </nav>
        </div>

        {/* Right action group */}
        <div className="flex items-center gap-3">
          {/* Offline Mode Indicator */}
          {isOffline && (
            <div
              title="Modo Offline Ativo: Dados cacheados localmente no Service Worker e IndexedDB"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-300 text-xs font-bold animate-pulse"
            >
              <WifiOff className="w-3.5 h-3.5 text-amber-500" />
              <span className="hidden sm:inline">Offline</span>
            </div>
          )}

          {/* Gamification Level & Streak pill */}
          {user && (
            <button
              onClick={() => onNavigate('dashboard')}
              title={`Ofensiva de estudos: ${stats?.streakDias || 1} dias | Nível ${stats?.nivel || 1} (${stats?.xp || 0} XP acumulados)`}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-slate-800 dark:text-slate-100 transition-colors text-xs font-bold cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
              <span>{stats?.streakDias || 1}d</span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span className="text-indigo-600 dark:text-indigo-400">Nv.{stats?.nivel || 1}</span>
            </button>
          )}

          {/* Usage limit meter */}
          <div
            title={`Você usou ${usageCount} de 100 mensagens ao tutor neste mês`}
            className="hidden sm:flex flex-col items-end gap-1 px-3 py-1.5 bg-slate-100 dark:bg-slate-800/70 rounded-xl border border-slate-200 dark:border-slate-700/60 cursor-help"
          >
            <div className="flex items-center gap-1.5 text-xs">
              <Sparkles className="w-3 h-3 text-indigo-500" />
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {usageCount}
                <span className="text-slate-400 font-normal">/100</span>
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">mensagens</span>
            </div>
            <div className="w-24 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  usagePercent >= 90
                    ? 'bg-rose-500'
                    : usagePercent >= 70
                    ? 'bg-amber-500'
                    : 'bg-indigo-600 dark:bg-indigo-400'
                }`}
                style={{ width: `${usagePercent}%` }}
              />
            </div>
          </div>

          {/* Notification Bell */}
          <NotificationBell
            onOpenReviews={onOpenReviews}
            onOpenCalendar={() => onNavigate('calendar')}
            onOpenSettings={() => onNavigate('settings')}
          />

          {/* Theme Toggle */}
          <button
            onClick={onToggleDarkMode}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title={isDarkMode ? 'Modo Claro' : 'Modo Escuro'}
            aria-label="Alternar tema"
          >
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          {/* User profile & logout */}
          {user && (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Usuário'}
                    className="w-9 h-9 rounded-full ring-2 ring-indigo-500/20 object-cover"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
                    {profile?.nome?.[0] || user.displayName?.[0] || 'U'}
                  </div>
                )}
                <div className="hidden lg:block text-left">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight truncate max-w-[130px]">
                    {profile?.nome || user.displayName}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[130px]">
                    {profile?.curso || 'Universitário'}
                  </div>
                </div>
              </div>

              <button
                onClick={logout}
                className="p-2 rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                title="Sair da conta"
                aria-label="Sair"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile navigation bottom/sub bar */}
      <div className="md:hidden flex items-center justify-around border-t border-slate-200 dark:border-slate-800 py-2 bg-slate-50/70 dark:bg-slate-900/70 px-2 text-xs">
        <button
          onClick={() => onNavigate('dashboard')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${
            currentView === 'dashboard'
              ? 'bg-indigo-600 text-white font-semibold'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          Painel
        </button>
        <button
          onClick={() => onNavigate('calendar')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${
            currentView === 'calendar'
              ? 'bg-indigo-600 text-white font-semibold'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Calendar className="w-4 h-4" />
          Provas
        </button>
        <button
          onClick={() => onNavigate('cursos')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${
            currentView === 'cursos'
              ? 'bg-indigo-600 text-white font-semibold'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Compass className="w-4 h-4" />
          Cursos
        </button>
        <button
          onClick={() => onNavigate('settings')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${
            currentView === 'settings'
              ? 'bg-indigo-600 text-white font-semibold'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Settings className="w-4 h-4" />
          Perfil
        </button>
      </div>
    </header>
  );
};
