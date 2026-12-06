import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NotificationProvider, useNotifications } from './contexts/NotificationContext';
import { LixeiraProvider } from './contexts/LixeiraContext';
import { LixeiraToast } from './components/LixeiraToast';
import { Sidebar, AppNavView } from './components/Sidebar';
import { PublicView } from './views/PublicView';
import { PublicFooter } from './components/PublicFooter';
import { PublicLegalModal } from './components/PublicLegalModal';
import { OnboardingModal } from './components/OnboardingModal';
import { DashboardView } from './views/DashboardView';
import { CentralIAsView } from './views/CentralIAsView';
import { CursosView } from './views/CursosView';
import { PesquisaCientificaView } from './views/PesquisaCientificaView';
import { CalendarView } from './views/CalendarView';
import { SettingsView } from './views/SettingsView';
import { DisciplinaView } from './views/DisciplinaView';
import { HistoricoView } from './views/HistoricoView';
import { LixeiraView } from './views/LixeiraView';
import { MeuDesempenhoView } from './views/MeuDesempenhoView';
import { FlashcardReviewModal } from './components/FlashcardReviewModal';
import { ForegroundNotificationToast } from './components/ForegroundNotificationToast';
import { NotificationBell } from './components/NotificationBell';
import { Disciplina, Flashcard } from './types';
import { GraduationCap, Menu } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from './firebase';
import { getOfflineFlashcards } from './utils/offlineStorage';

function MainApp() {
  const { user, profile, loading } = useAuth();
  const { foregroundAlert, fecharForegroundAlert } = useNotifications();

  const [currentView, setCurrentView] = useState<AppNavView>('dashboard');
  const [selectedDisciplina, setSelectedDisciplina] = useState<Disciplina | null>(null);
  const [cardsEmRevisao, setCardsEmRevisao] = useState<Flashcard[] | null>(null);
  const [cursosTab, setCursosTab] = useState<'explorar' | 'trilhas' | 'meus_cursos' | 'certificados'>('explorar');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modal para exibir páginas públicas (Sobre, Contato, Termos, Privacidade)
  const [legalModalPage, setLegalModalPage] = useState<'sobre' | 'contato' | 'termos' | 'privacidade' | null>(null);

  // Dark mode por padrão escuro (dark)
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('estuda_dark_mode');
    if (saved !== null) {
      return saved === 'true';
    }
    return true; // Tema escuro por padrão
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('estuda_dark_mode', String(isDarkMode));
  }, [isDarkMode]);

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => !prev);
  };

  // Revisão sob demanda
  const abrirRevisaoGeral = async () => {
    if (!user) return;
    try {
      const discSnap = await getDocs(collection(db, 'users', user.uid, 'disciplinas'));
      const cardsPendentes: Flashcard[] = [];
      const todosCards: Flashcard[] = [];
      const hoje = new Date().toISOString().split('T')[0];

      for (const d of discSnap.docs) {
        const cardsSnap = await getDocs(collection(db, 'users', user.uid, 'disciplinas', d.id, 'cards'));
        for (const c of cardsSnap.docs) {
          const item = { id: c.id, ...(c.data() as Omit<Flashcard, 'id'>) };
          todosCards.push(item);
          if (item.proximaRevisao && item.proximaRevisao.split('T')[0] <= hoje) {
            cardsPendentes.push(item);
          }
        }
      }

      if (cardsPendentes.length > 0) {
        setCardsEmRevisao(cardsPendentes);
      } else if (todosCards.length > 0) {
        setCardsEmRevisao(todosCards.slice(0, 10));
      } else {
        const offlineCards = getOfflineFlashcards(user.uid);
        if (offlineCards.length > 0) {
          const pendentesOffline = offlineCards.filter(
            (c) => (c.proximaRevisao || '').split('T')[0] <= hoje
          );
          setCardsEmRevisao(pendentesOffline.length > 0 ? pendentesOffline : offlineCards.slice(0, 10));
        } else {
          alert('Nenhum flashcard cadastrado ainda. Crie novos flashcards em suas disciplinas.');
        }
      }
    } catch (err) {
      console.warn('Erro ao carregar flashcards remotos:', err);
      const offlineCards = getOfflineFlashcards(user.uid);
      if (offlineCards.length > 0) {
        const hoje = new Date().toISOString().split('T')[0];
        const pendentesOffline = offlineCards.filter(
          (c) => (c.proximaRevisao || '').split('T')[0] <= hoje
        );
        setCardsEmRevisao(pendentesOffline.length > 0 ? pendentesOffline : offlineCards.slice(0, 10));
      }
    }
  };

  // Carregamento inicial de autenticação
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-slate-100">
        <div className="flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-purple-600 flex items-center justify-center text-white shadow-xl shadow-purple-600/30 animate-pulse">
            <GraduationCap className="w-8 h-8" />
          </div>
          <div className="text-center space-y-1">
            <h2 className="text-xl font-black text-white">
              Estuda<span className="text-purple-400">.ai</span>
            </h2>
            <p className="text-xs text-slate-400">Carregando seu ambiente universitário...</p>
          </div>
        </div>
      </div>
    );
  }

  // Se o aluno não estiver autenticado -> Mostra páginas públicas (Início, Sobre, Contato, Termos, Privacidade)
  if (!user) {
    return <PublicView isDarkMode={isDarkMode} onToggleDarkMode={toggleDarkMode} />;
  }

  // Verifica se o aluno precisa passar pelo fluxo de primeiro acesso (onboarding)
  const precisaOnboarding = Boolean(profile && !profile.dataAceiteTermos);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col md:flex-row transition-colors selection:bg-purple-600 selection:text-white">
      {/* Toast flutuante de alertas em primeiro plano */}
      <ForegroundNotificationToast
        alert={foregroundAlert}
        onClose={fecharForegroundAlert}
        onOpenReviews={abrirRevisaoGeral}
        onOpenCalendar={() => setCurrentView('calendar')}
      />

      {/* Menu Lateral (Sidebar) Responsivo */}
      <Sidebar
        currentView={currentView}
        onNavigate={(view) => {
          setSelectedDisciplina(null);
          setCurrentView(view);
        }}
        isDarkMode={isDarkMode}
        onToggleDarkMode={toggleDarkMode}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Área Principal de Conteúdo */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Header Mobile */}
        <header className="h-16 px-4 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md flex md:hidden items-center justify-between sticky top-0 z-30">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"
            aria-label="Abrir menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center text-white">
              <GraduationCap className="w-4 h-4" />
            </div>
            <span className="font-black text-slate-900 dark:text-white">
              Estuda<span className="text-purple-600 dark:text-purple-400">.ai</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <NotificationBell onOpenReviews={abrirRevisaoGeral} />
          </div>
        </header>

        {/* Conteúdo Dinâmico das Telas */}
        <main className="flex-1 pb-12">
          {currentView === 'disciplina' && selectedDisciplina ? (
            <DisciplinaView
              disciplina={selectedDisciplina}
              onBack={() => {
                setSelectedDisciplina(null);
                setCurrentView('dashboard');
              }}
              onOpenFlashcardReview={(cards) => setCardsEmRevisao(cards)}
            />
          ) : currentView === 'central_ias' ? (
            <CentralIAsView
              onNavigate={(view) => {
                setSelectedDisciplina(null);
                setCurrentView(view);
              }}
            />
          ) : currentView === 'cursos' ? (
            <CursosView
              initialTab={cursosTab}
              onTabChange={setCursosTab}
            />
          ) : currentView === 'pesquisa_cientifica' ? (
            <PesquisaCientificaView />
          ) : currentView === 'desempenho' ? (
            <MeuDesempenhoView
              onNavigateToTutor={(disc, _topico) => {
                setSelectedDisciplina(disc);
                setCurrentView('disciplina');
              }}
              onNavigateToTreino={(disc, _topico) => {
                setSelectedDisciplina(disc);
                setCurrentView('disciplina');
              }}
              onNavigateToCursos={() => setCurrentView('cursos')}
              onNavigateToIAs={() => setCurrentView('central_ias')}
            />
          ) : currentView === 'lixeira' ? (
            <LixeiraView />
          ) : currentView === 'calendar' ? (
            <CalendarView />
          ) : currentView === 'historico' ? (
            <HistoricoView
              onSelectDisciplina={(disc) => {
                setSelectedDisciplina(disc);
                setCurrentView('disciplina');
              }}
              onBackToDashboard={() => setCurrentView('dashboard')}
            />
          ) : currentView === 'settings' ? (
            <SettingsView />
          ) : (
            <DashboardView
              onSelectDisciplina={(disc) => {
                setSelectedDisciplina(disc);
                setCurrentView('disciplina');
              }}
              onNavigateToCalendar={() => setCurrentView('calendar')}
              onNavigateToCursos={() => {
                setCursosTab('meus_cursos');
                setCurrentView('cursos');
              }}
              onStartReviewCards={(cards) => setCardsEmRevisao(cards)}
            />
          )}
        </main>

        {/* Rodapé presente em todas as páginas */}
        <PublicFooter onOpenPage={(page) => setLegalModalPage(page)} />
      </div>

      {/* Fluxo de Primeiro Acesso (Onboarding em 3 telas) */}
      {precisaOnboarding && (
        <OnboardingModal
          isOpen={precisaOnboarding}
          onComplete={() => {
            // Concluído
          }}
          onViewLegal={(type) => setLegalModalPage(type)}
        />
      )}

      {/* Modal para visualizar Sobre, Contato, Termos ou Privacidade */}
      <PublicLegalModal
        page={legalModalPage}
        onClose={() => setLegalModalPage(null)}
      />

      {/* Modal de Revisão Espaçada (SM-2) */}
      {cardsEmRevisao && (
        <FlashcardReviewModal
          cards={cardsEmRevisao}
          onClose={() => setCardsEmRevisao(null)}
        />
      )}

      {/* Toast flutuante de Desfazer Exclusão (10 segundos) */}
      <LixeiraToast />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <LixeiraProvider>
          <MainApp />
        </LixeiraProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}

