import React, { useState } from 'react';
import {
  GraduationCap,
  Sparkles,
  ArrowRight,
  BrainCircuit,
  Flame,
  Bot,
  Compass,
  CheckCircle2,
  Mail,
  Send,
  Shield,
  FileText,
  Lock,
  Moon,
  Sun,
  AlertCircle,
} from 'lucide-react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { PublicFooter } from '../components/PublicFooter';

export type PublicPageTab = 'inicio' | 'sobre' | 'contato' | 'termos' | 'privacidade';

interface PublicViewProps {
  initialTab?: PublicPageTab;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export const PublicView: React.FC<PublicViewProps> = ({
  initialTab = 'inicio',
  isDarkMode = true,
  onToggleDarkMode,
}) => {
  const { loginWithGoogle } = useAuth();
  const [currentTab, setCurrentTab] = useState<PublicPageTab>(initialTab);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Formulário de contato
  const [contatoNome, setContatoNome] = useState('');
  const [contatoEmail, setContatoEmail] = useState('');
  const [contatoMensagem, setContatoMensagem] = useState('');
  const [enviandoContato, setEnviandoContato] = useState(false);
  const [contatoSucesso, setContatoSucesso] = useState(false);
  const [contatoErro, setContatoErro] = useState<string | null>(null);

  const handleLogin = async () => {
    try {
      setAuthLoading(true);
      setAuthError(null);
      await loginWithGoogle();
    } catch (err: any) {
      console.error(err);
      setAuthError('Não foi possível entrar com o Google. Verifique sua conexão e tente novamente.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEnviarContato = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contatoNome.trim() || !contatoEmail.trim() || !contatoMensagem.trim()) {
      setContatoErro('Por favor, preencha todos os campos do formulário.');
      return;
    }

    try {
      setEnviandoContato(true);
      setContatoErro(null);
      await addDoc(collection(db, 'feedbacks'), {
        tipo: 'Contato',
        nome: contatoNome.trim(),
        email: contatoEmail.trim(),
        mensagem: contatoMensagem.trim(),
        criadoEm: new Date().toISOString(),
      });
      setContatoSucesso(true);
      setContatoNome('');
      setContatoEmail('');
      setContatoMensagem('');
    } catch (err) {
      console.error('Erro ao enviar mensagem de contato:', err);
      setContatoErro('Ocorreu um erro ao enviar sua mensagem. Tente novamente mais tarde.');
    } finally {
      setEnviandoContato(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors selection:bg-purple-600 selection:text-white">
      {/* Top Navbar pública */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo / Marca */}
          <button
            onClick={() => setCurrentTab('inicio')}
            className="flex items-center gap-2.5 text-left group focus:outline-none cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-600 flex items-center justify-center text-white shadow-md shadow-purple-600/30 group-hover:scale-105 transition-transform">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                  Estuda<span className="text-purple-600 dark:text-purple-400">.ai</span>
                </span>
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                  Brasil
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                Assistente Universitário com IA
              </p>
            </div>
          </button>

          {/* Links de navegação pública */}
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            <button
              onClick={() => setCurrentTab('inicio')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                currentTab === 'inicio'
                  ? 'text-purple-600 dark:text-purple-400 font-semibold bg-purple-50 dark:bg-purple-950/50'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Início
            </button>
            <button
              onClick={() => setCurrentTab('sobre')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                currentTab === 'sobre'
                  ? 'text-purple-600 dark:text-purple-400 font-semibold bg-purple-50 dark:bg-purple-950/50'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Sobre
            </button>
            <button
              onClick={() => setCurrentTab('contato')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                currentTab === 'contato'
                  ? 'text-purple-600 dark:text-purple-400 font-semibold bg-purple-50 dark:bg-purple-950/50'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Contato
            </button>
            <button
              onClick={() => setCurrentTab('termos')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                currentTab === 'termos'
                  ? 'text-purple-600 dark:text-purple-400 font-semibold bg-purple-50 dark:bg-purple-950/50'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Termos de uso
            </button>
            <button
              onClick={() => setCurrentTab('privacidade')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                currentTab === 'privacidade'
                  ? 'text-purple-600 dark:text-purple-400 font-semibold bg-purple-50 dark:bg-purple-950/50'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Política de privacidade
            </button>
          </nav>

          {/* Ações (Alternador tema + Entrar) */}
          <div className="flex items-center gap-2.5">
            {onToggleDarkMode && (
              <button
                onClick={onToggleDarkMode}
                className="p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title={isDarkMode ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
                aria-label="Alternar tema"
              >
                {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-purple-600" />}
              </button>
            )}

            <button
              onClick={handleLogin}
              disabled={authLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-purple-600 hover:bg-purple-700 text-white shadow-sm shadow-purple-600/30 transition-all cursor-pointer disabled:opacity-50"
            >
              <span>Entrar</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo principal baseado na aba ativa */}
      <main className="flex-1 flex flex-col justify-center">
        {/* ========================================================= */}
        {/* 1. PÁGINA INICIAL                                         */}
        {/* ========================================================= */}
        {currentTab === 'inicio' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            <div className="text-center max-w-3xl mx-auto space-y-6 mb-16">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800/80 text-purple-700 dark:text-purple-300 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 animate-pulse" />
                <span>Assistente de estudos com IA para universitários brasileiros</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.12]">
                Estude melhor com IA, <span className="text-purple-600 dark:text-purple-400">sem atalhos</span>.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto">
                O aluno sobe o material das disciplinas e usa agentes de IA para entender o conteúdo, treinar para provas e organizar o semestre. A IA ensina, não entrega trabalhos prontos.
              </p>

              {/* Botões Criar conta grátis e Entrar */}
              <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
                <button
                  onClick={handleLogin}
                  disabled={authLoading}
                  className="w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-base shadow-xl shadow-purple-600/30 hover:shadow-purple-600/40 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer disabled:opacity-60"
                >
                  {authLoading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="currentColor"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                  )}
                  <span>Criar conta grátis</span>
                </button>

                <button
                  onClick={handleLogin}
                  disabled={authLoading}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 font-semibold text-base shadow-xs transition-all cursor-pointer"
                >
                  <span>Entrar com Google</span>
                  <ArrowRight className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                </button>
              </div>

              {authError && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs max-w-md mx-auto">
                  {authError}
                </div>
              )}
            </div>

            {/* Os 4 Cards Principais */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Card 1: Tutor Socrático */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 shadow-xs hover:border-purple-500/50 hover:shadow-lg hover:shadow-purple-500/5 transition-all text-left">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-5">
                  <BrainCircuit className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">
                  Tutor socrático
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Guia você com perguntas, analogias e reflexões em vez de dar respostas prontas, garantindo aprendizado real e integridade acadêmica.
                </p>
              </div>

              {/* Card 2: Flashcards com revisão espaçada */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 shadow-xs hover:border-purple-500/50 hover:shadow-lg hover:shadow-purple-500/5 transition-all text-left">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-5">
                  <Flame className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">
                  Flashcards com revisão espaçada
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Memorização ativa com algoritmo SM-2. Conceitos difíceis e erros de simulados voltam no momento ideal para fixar no cérebro.
                </p>
              </div>

              {/* Card 3: Central de IAs */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 shadow-xs hover:border-purple-500/50 hover:shadow-lg hover:shadow-purple-500/5 transition-all text-left">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-5">
                  <Bot className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">
                  Central de IAs
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Agentes especializados para cada etapa: leitura de materiais com citação de página [p. X], geração de simulados e planejamento de estudos.
                </p>
              </div>

              {/* Card 4: Cursos e horas complementares */}
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 shadow-xs hover:border-purple-500/50 hover:shadow-lg hover:shadow-purple-500/5 transition-all text-left">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-5">
                  <Compass className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">
                  Cursos e horas complementares
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Mais de 100 sites e plataformas gratuitas catalogadas, controle de certificados, trilhas por área e progresso da meta semanal de horas.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* 2. SOBRE                                                  */}
        {/* ========================================================= */}
        {currentTab === 'sobre' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 text-xs font-semibold">
                  <Shield className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  <span>Sobre o Estuda.ai</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                  Apoiando a jornada universitária com tecnologia responsável
                </h1>
              </div>

              {/* Texto exato solicitado no prompt */}
              <div className="prose prose-slate dark:prose-invert max-w-none text-slate-600 dark:text-slate-300 space-y-4 text-base sm:text-lg leading-relaxed">
                <p>
                  O <strong>Estuda.ai</strong> organiza disciplinas, materiais e provas; transforma PDFs em resumos e flashcards; tem um Tutor que guia com perguntas em vez de dar respostas prontas; traz um catálogo de mais de 100 sites de cursos, muitos gratuitos; ajuda com certificados e horas complementares. Desenvolvido seguindo os princípios da LGPD.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm mb-1.5 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    Educação Ativa
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Incentivamos a compreensão dos fundamentos. Você aprende construindo o raciocínio junto com agentes de inteligência artificial.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm mb-1.5 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    Privacidade por Padrão
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Seus materiais, anotações e documentos são privados e protegidos. Somente você tem acesso aos seus registros de estudo.
                  </p>
                </div>
              </div>

              <div className="pt-2 text-center">
                <button
                  onClick={handleLogin}
                  disabled={authLoading}
                  className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-md shadow-purple-600/30 transition-all cursor-pointer"
                >
                  <span>Começar agora gratuitamente</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* 3. CONTATO                                                */}
        {/* ========================================================= */}
        {currentTab === 'contato' && (
          <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            <div className="p-8 sm:p-10 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto mb-3">
                  <Mail className="w-6 h-6" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  Fale com a equipe do Estuda.ai
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Dúvidas, sugestões ou suporte para sua instituição de ensino.
                </p>
              </div>

              {/* E-mail de contato informado */}
              <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800/80 flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-300 font-medium">E-mail de contato direto:</span>
                <a
                  href="mailto:samuellemos.estudai@gmail.com"
                  className="font-bold text-purple-600 dark:text-purple-400 hover:underline"
                >
                  samuellemos.estudai@gmail.com
                </a>
              </div>

              {contatoSucesso ? (
                <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                  <h3 className="font-bold text-emerald-900 dark:text-emerald-200">
                    Mensagem enviada com sucesso!
                  </h3>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300/90">
                    Sua mensagem foi salva com o tipo Contato. Responderemos em breve pelo seu e-mail.
                  </p>
                  <button
                    onClick={() => setContatoSucesso(false)}
                    className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer pt-2"
                  >
                    Enviar outra mensagem
                  </button>
                </div>
              ) : (
                <form onSubmit={handleEnviarContato} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Seu Nome Completo
                    </label>
                    <input
                      type="text"
                      required
                      value={contatoNome}
                      onChange={(e) => setContatoNome(e.target.value)}
                      placeholder="Ex: Ana Clara Silva"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Seu E-mail
                    </label>
                    <input
                      type="email"
                      required
                      value={contatoEmail}
                      onChange={(e) => setContatoEmail(e.target.value)}
                      placeholder="seu.email@universidade.edu.br"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Mensagem
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={contatoMensagem}
                      onChange={(e) => setContatoMensagem(e.target.value)}
                      placeholder="Como podemos te ajudar hoje?"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                    />
                  </div>

                  {contatoErro && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{contatoErro}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={enviandoContato}
                    className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-md shadow-purple-600/30 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {enviandoContato ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>Enviar Mensagem</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* 4. TERMOS DE USO                                          */}
        {/* ========================================================= */}
        {currentTab === 'termos' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 text-xs font-semibold">
                  <FileText className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  <span>Condições de Uso</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                  Termos de Uso do Estuda.ai
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Leia com atenção as regras de utilização da plataforma universitária.
                </p>
              </div>

              {/* Lista dos 5 itens obrigatórios do prompt */}
              <ol className="space-y-4 text-slate-700 dark:text-slate-300 text-base list-decimal list-inside leading-relaxed bg-slate-50/70 dark:bg-slate-950/60 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800/80">
                <li className="pl-2">
                  <span className="font-semibold text-slate-900 dark:text-white">Ferramenta de apoio:</span> O Estuda.ai é uma ferramenta de apoio aos estudos. A IA pode cometer erros: confira as informações nas fontes indicadas.
                </li>
                <li className="pl-2">
                  <span className="font-semibold text-slate-900 dark:text-white">Integridade acadêmica:</span> É proibido usar o app para produzir trabalhos, provas ou avaliações para entregar como se fossem de sua autoria.
                </li>
                <li className="pl-2">
                  <span className="font-semibold text-slate-900 dark:text-white">Direitos autorais e materiais:</span> Envie apenas materiais que você tem direito de usar para estudo pessoal.
                </li>
                <li className="pl-2">
                  <span className="font-semibold text-slate-900 dark:text-white">Serviços de terceiros:</span> Os links de cursos e ferramentas levam a sites de terceiros, que têm seus próprios termos e preços.
                </li>
                <li className="pl-2">
                  <span className="font-semibold text-slate-900 dark:text-white">Suspensão de contas:</span> Podemos suspender contas que violem estes termos.
                </li>
              </ol>

              <div className="pt-2 flex justify-between items-center text-xs text-slate-500">
                <span>Versão 1.0 • Vigência Imediata</span>
                <button
                  onClick={() => setCurrentTab('privacidade')}
                  className="text-purple-600 dark:text-purple-400 font-semibold hover:underline cursor-pointer"
                >
                  Ver Política de Privacidade →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* 5. POLÍTICA DE PRIVACIDADE                                */}
        {/* ========================================================= */}
        {currentTab === 'privacidade' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 text-xs font-semibold">
                  <Lock className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  <span>Proteção de Dados & LGPD</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                  Política de Privacidade do Estuda.ai
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Transparência total sobre como tratamos seus dados acadêmicos sob a Lei Geral de Proteção de Dados (LGPD).
                </p>
              </div>

              {/* Lista dos 6 itens obrigatórios do prompt */}
              <ol className="space-y-5 text-slate-700 dark:text-slate-300 text-base list-decimal list-inside leading-relaxed bg-slate-50/70 dark:bg-slate-950/60 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800/80">
                <li className="pl-2">
                  <strong className="text-slate-900 dark:text-white">Quais dados coletamos:</strong> nome e e-mail do login; instituição, curso, semestre e metas informados por você; materiais que você envia; histórico de questões, flashcards e conversas com o Tutor; cursos e certificados que você registra.
                </li>
                <li className="pl-2">
                  <strong className="text-slate-900 dark:text-white">Para que usamos:</strong> personalizar o app, gerar resumos, questões e respostas com IA, mostrar seu progresso e sugerir cursos e ferramentas. Não vendemos seus dados.
                </li>
                <li className="pl-2">
                  <strong className="text-slate-900 dark:text-white">Inteligência artificial:</strong> seus materiais e perguntas são processados pela API do Google Gemini apenas para gerar as respostas do app.
                </li>
                <li className="pl-2">
                  <strong className="text-slate-900 dark:text-white">Quem vê seus dados:</strong> só você. Certificados, materiais e conversas são privados.
                </li>
                <li className="pl-2">
                  <strong className="text-slate-900 dark:text-white">Seus direitos (LGPD):</strong> você pode ver, corrigir, baixar ou excluir seus dados a qualquer momento em Configurações.
                </li>
                <li className="pl-2">
                  <strong className="text-slate-900 dark:text-white">Contato:</strong>{' '}
                  <a
                    href="mailto:samuellemos.estudai@gmail.com"
                    className="text-purple-600 dark:text-purple-400 font-semibold hover:underline"
                  >
                    samuellemos.estudai@gmail.com
                  </a>
                </li>
              </ol>

              <div className="pt-2 flex justify-between items-center text-xs text-slate-500">
                <span>Em conformidade com a Lei Federal nº 13.709/2018 (LGPD)</span>
                <button
                  onClick={() => setCurrentTab('termos')}
                  className="text-purple-600 dark:text-purple-400 font-semibold hover:underline cursor-pointer"
                >
                  Ver Termos de Uso →
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Rodapé presente em todas as páginas públicas */}
      <PublicFooter onOpenPage={(page) => setCurrentTab(page)} />
    </div>
  );
};
