import React, { useState } from 'react';
import {
  GraduationCap,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Building,
  BookOpen,
  Award,
  Layers,
} from 'lucide-react';
import { AreaCurso, UserProfile } from '../types';
import { useAuth } from '../contexts/AuthContext';

interface OnboardingModalProps {
  isOpen: boolean;
  onComplete: () => void;
  onViewLegal: (type: 'termos' | 'privacidade') => void;
}

const AREAS_CURSO: AreaCurso[] = [
  'Administração e Negócios',
  'Finanças',
  'Tecnologia, Dados e IA',
  'Saúde',
  'Direito e Gestão Pública',
  'Engenharias e Exatas',
  'Educação e Licenciaturas',
  'Artes e Design',
  'Outra',
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  onComplete,
  onViewLegal,
}) => {
  const { user, profile, updateProfile } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Campos do formulário
  const [nome, setNome] = useState(profile?.nome || user?.displayName || '');
  const [instituicao, setInstituicao] = useState(profile?.instituicao || '');
  const [curso, setCurso] = useState(profile?.curso || '');
  const [semestre, setSemestre] = useState(profile?.semestre || '1');
  const [areaCurso, setAreaCurso] = useState<AreaCurso | string>(
    profile?.areaCurso || 'Tecnologia, Dados e IA'
  );
  const [metaHoras, setMetaHoras] = useState<number | ''>(
    profile?.metaHorasComplementares !== undefined ? profile.metaHorasComplementares : 120
  );
  const [horasIniciais, setHorasIniciais] = useState<number | ''>(
    profile?.horasIniciais !== undefined ? profile.horasIniciais : 0
  );
  const [aceitouTermos, setAceitouTermos] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleNextStep1 = () => {
    setStep(2);
  };

  const handleNextStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      setErro('Por favor, informe seu nome.');
      return;
    }
    if (!instituicao.trim()) {
      setErro('Por favor, informe sua instituição de ensino.');
      return;
    }
    if (!curso.trim()) {
      setErro('Por favor, informe seu curso de graduação.');
      return;
    }
    setErro(null);
    setStep(3);
  };

  const handleConcluirOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aceitouTermos) {
      setErro('É obrigatório aceitar os Termos de uso e a Política de privacidade para prosseguir.');
      return;
    }

    try {
      setSalvando(true);
      setErro(null);
      const metaNumber = metaHoras === '' ? 100 : Math.max(0, Number(metaHoras));
      const horasIniciaisNumber = horasIniciais === '' ? 0 : Math.max(0, Number(horasIniciais));
      const dataAceite = new Date().toISOString();

      await updateProfile({
        nome: nome.trim(),
        instituicao: instituicao.trim(),
        curso: curso.trim(),
        areaCurso,
        semestre: String(semestre),
        metaHorasComplementares: metaNumber,
        horasIniciais: horasIniciaisNumber,
        plano: 'Grátis',
        dataAceiteTermos: dataAceite,
        criadoEm: profile?.criadoEm || dataAceite,
      });

      onComplete();
    } catch (err) {
      console.error('Erro ao salvar dados de primeiro acesso:', err);
      setErro('Falha ao gravar suas preferências. Tente novamente.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden transition-all my-8">
        {/* Barra de Progresso em 3 etapas */}
        <div className="px-8 pt-7 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center justify-between text-xs font-semibold text-purple-600 dark:text-purple-400 mb-2.5">
            <span>Passo {step} de 3</span>
            <span>{step === 1 ? '33%' : step === 2 ? '66%' : '100%'} concluído</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-purple-600 rounded-full transition-all duration-300 ease-out"
              style={{ width: step === 1 ? '33.33%' : step === 2 ? '66.66%' : '100%' }}
            />
          </div>
        </div>

        {/* TELA 1: Boas-vindas */}
        {step === 1 && (
          <div className="p-8 sm:p-10 space-y-6">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-purple-600 flex items-center justify-center text-white mx-auto shadow-lg shadow-purple-600/30">
                <GraduationCap className="w-9 h-9" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                Bem-vindo ao Estuda.ai!
              </h2>
              <p className="text-base text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                Vamos personalizar o app para você em menos de 1 minuto.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-800/60 flex items-start gap-3.5">
                <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm">
                  <strong className="text-slate-900 dark:text-white font-semibold">Tutor socrático personalizado:</strong>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                    Ensina você com reflexões passo a passo, sem atalhos que prejudiquem seu aprendizado.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-800/60 flex items-start gap-3.5">
                <Clock className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm">
                  <strong className="text-slate-900 dark:text-white font-semibold">Horas complementares sob controle:</strong>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                    Acompanhe sua meta semestral e descubra sites de cursos recomendados para o seu curso.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4">
              <button
                type="button"
                onClick={handleNextStep1}
                className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-base shadow-lg shadow-purple-600/30 transition-all cursor-pointer"
              >
                <span>Continuar</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* TELA 2: Sobre você */}
        {step === 2 && (
          <form onSubmit={handleNextStep2} className="p-8 sm:p-10 space-y-5">
            <div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Sobre você
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Conte-nos sobre sua graduação para ajustarmos as recomendações acadêmicas.
              </p>
            </div>

            <div className="space-y-4">
              {/* Nome */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Seu Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Carlos Eduardo Santos"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              {/* Instituição de ensino */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  <span>Instituição de Ensino *</span>
                </label>
                <input
                  type="text"
                  required
                  value={instituicao}
                  onChange={(e) => setInstituicao(e.target.value)}
                  placeholder="Ex: USP, UFRJ, PUC, Unicamp, Mackenzie..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              {/* Curso de graduação */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  <span>Curso de Graduação *</span>
                </label>
                <input
                  type="text"
                  required
                  value={curso}
                  onChange={(e) => setCurso(e.target.value)}
                  placeholder="Ex: Engenharia Civil, Direito, Medicina, Administração..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Semestre atual (1 a 12) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Semestre Atual (1 a 12) *
                  </label>
                  <select
                    value={semestre}
                    onChange={(e) => setSemestre(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((num) => (
                      <option key={num} value={String(num)}>
                        {num}º Semestre / Período
                      </option>
                    ))}
                  </select>
                </div>

                {/* Área do curso */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Área do Curso *
                  </label>
                  <select
                    value={areaCurso}
                    onChange={(e) => setAreaCurso(e.target.value as AreaCurso)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {AREAS_CURSO.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {erro && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
                {erro}
              </div>
            )}

            <div className="pt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex items-center justify-center gap-1.5 px-5 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Voltar</span>
              </button>
              <button
                type="submit"
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-md shadow-purple-600/30 transition-all cursor-pointer"
              >
                <span>Avançar para Horas</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* TELA 3: Horas complementares */}
        {step === 3 && (
          <form onSubmit={handleConcluirOnboarding} className="p-8 sm:p-10 space-y-5">
            <div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Horas complementares
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Configure sua meta acadêmica e aceite os termos para iniciar.
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Meta de horas do curso */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                    <span>Meta de Horas do Curso *</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={metaHoras}
                    onChange={(e) => setMetaHoras(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Ex: 120"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                {/* Horas que o aluno já tem (opcional) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Horas que Já Possui (opcional)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={horasIniciais}
                    onChange={(e) => setHorasIniciais(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Ex: 20"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Dica exigida no prompt */}
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <span className="font-bold text-amber-700 dark:text-amber-400">Dica:</span>
                <p>
                  Você encontra a meta no projeto pedagógico do seu curso ou com a coordenação.
                </p>
              </div>

              {/* Caixa obrigatória do prompt */}
              <div className="pt-2">
                <label className="flex items-start gap-3 p-4 rounded-2xl border border-purple-200 dark:border-purple-800/80 bg-purple-50/50 dark:bg-purple-950/30 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aceitouTermos}
                    onChange={(e) => setAceitouTermos(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                  />
                  <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-snug">
                    Li e aceito os{' '}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewLegal('termos');
                      }}
                      className="text-purple-600 dark:text-purple-400 font-bold hover:underline"
                    >
                      Termos de uso
                    </button>{' '}
                    e a{' '}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewLegal('privacidade');
                      }}
                      className="text-purple-600 dark:text-purple-400 font-bold hover:underline"
                    >
                      Política de privacidade
                    </button>
                    .
                  </span>
                </label>
              </div>
            </div>

            {erro && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
                {erro}
              </div>
            )}

            <div className="pt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="flex items-center justify-center gap-1.5 px-5 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Voltar</span>
              </button>
              <button
                type="submit"
                disabled={salvando || !aceitouTermos}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-lg shadow-purple-600/30 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {salvando ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>Concluir e Começar</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
