import React, { useState } from 'react';
import {
  User,
  GraduationCap,
  ShieldAlert,
  Download,
  Trash2,
  Save,
  CheckCircle2,
  Sparkles,
  BookOpen,
  Layers,
  AlertTriangle,
  Bell,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Calendar,
  Brain,
  Smartphone,
  Target,
  Building,
  Award,
} from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { AreaCurso } from '../types';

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

export const SettingsView: React.FC = () => {
  const { user, profile, stats, updateProfile, excluirContaLGPD } = useAuth();
  const {
    permission,
    fcmToken,
    preferences,
    updatePreferences,
    requestPushPermission,
    testarNotificacao,
  } = useNotifications();

  const [copiedToken, setCopiedToken] = useState(false);
  const [testandoTipo, setTestandoTipo] = useState<'prova' | 'revisao' | null>(null);

  const [nome, setNome] = useState(profile?.nome || user?.displayName || '');
  const [instituicao, setInstituicao] = useState(profile?.instituicao || '');
  const [curso, setCurso] = useState(profile?.curso || '');
  const [areaCurso, setAreaCurso] = useState<AreaCurso | string>(
    profile?.areaCurso || 'Tecnologia, Dados e IA'
  );
  const [semestre, setSemestre] = useState(profile?.semestre || '1');
  const [metaHorasComplementares, setMetaHorasComplementares] = useState<number | ''>(
    profile?.metaHorasComplementares !== undefined ? profile.metaHorasComplementares : 120
  );
  const [horasIniciais, setHorasIniciais] = useState<number | ''>(
    profile?.horasIniciais !== undefined ? profile.horasIniciais : 0
  );
  const [metaHorasSemanais, setMetaHorasSemanais] = useState<number | ''>(
    profile?.metaHorasSemanais !== undefined ? profile.metaHorasSemanais : 5
  );
  const [salvando, setSalvando] = useState(false);
  const [salvoSucesso, setSalvoSucesso] = useState(false);

  // LGPD deletion modal
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [confirmInput, setConfirmInput] = useState('');
  const [excluindo, setExcluindo] = useState(false);
  const [exportando, setExportando] = useState(false);

  const handleSalvarPerfil = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSalvando(true);
      setSalvoSucesso(false);
      const metaNumber = metaHorasSemanais === '' ? 5 : Math.max(0, Number(metaHorasSemanais));
      const metaComplementaresNum =
        metaHorasComplementares === '' ? 100 : Math.max(0, Number(metaHorasComplementares));
      const horasIniciaisNum = horasIniciais === '' ? 0 : Math.max(0, Number(horasIniciais));

      await updateProfile({
        nome: nome.trim(),
        instituicao: instituicao.trim(),
        curso: curso.trim(),
        areaCurso,
        semestre: String(semestre).trim(),
        metaHorasComplementares: metaComplementaresNum,
        horasIniciais: horasIniciaisNum,
        metaHorasSemanais: metaNumber,
      });
      setSalvoSucesso(true);
      setTimeout(() => setSalvoSucesso(false), 3000);
    } catch (err) {
      console.error(err);
      alert('Erro ao salvar informações de perfil.');
    } finally {
      setSalvando(false);
    }
  };

  const handleExportarDadosLGPD = async () => {
    if (!user) return;
    try {
      setExportando(true);
      const uid = user.uid;

      // Coleta completa de todos os dados do aluno para LGPD
      const dadosExportados: any = {
        usuario: {
          uid,
          email: user.email,
          nome: profile?.nome,
          instituicao: profile?.instituicao,
          curso: profile?.curso,
          areaCurso: profile?.areaCurso,
          semestre: profile?.semestre,
          metaHorasComplementares: profile?.metaHorasComplementares,
          horasIniciais: profile?.horasIniciais,
          metaHorasSemanais: profile?.metaHorasSemanais,
          plano: profile?.plano || 'Grátis',
          dataAceiteTermos: profile?.dataAceiteTermos,
          criadoEm: profile?.criadoEm || profile?.createdAt,
        },
        estatisticas: stats,
        disciplinas: [],
        cursos: [],
        certificados: [],
      };

      // 1. Disciplinas e subcoleções
      const discSnap = await getDocs(collection(db, 'users', uid, 'disciplinas'));
      for (const d of discSnap.docs) {
        const discData: any = { id: d.id, ...d.data(), materiais: [], provas: [], flashcards: [] };

        const matSnap = await getDocs(collection(db, 'users', uid, 'disciplinas', d.id, 'materiais'));
        discData.materiais = matSnap.docs.map((m) => ({ id: m.id, ...m.data() }));

        const provasSnap = await getDocs(collection(db, 'users', uid, 'disciplinas', d.id, 'provas'));
        discData.provas = provasSnap.docs.map((p) => ({ id: p.id, ...p.data() }));

        const cardsSnap = await getDocs(collection(db, 'users', uid, 'disciplinas', d.id, 'cards'));
        discData.flashcards = cardsSnap.docs.map((c) => ({ id: c.id, ...c.data() }));

        dadosExportados.disciplinas.push(discData);
      }

      // 2. Cursos registrados
      try {
        const cursosSnap = await getDocs(collection(db, 'users', uid, 'cursos'));
        dadosExportados.cursos = cursosSnap.docs.map((c) => ({ id: c.id, ...c.data() }));
      } catch (err) {
        console.warn('Cursos não encontrados para exportar:', err);
      }

      // 3. Certificados emitidos
      try {
        const certSnap = await getDocs(collection(db, 'users', uid, 'certificados'));
        dadosExportados.certificados = certSnap.docs.map((c) => ({ id: c.id, ...c.data() }));
      } catch (err) {
        console.warn('Certificados não encontrados para exportar:', err);
      }

      // Download do arquivo JSON
      const blob = new Blob([JSON.stringify(dadosExportados, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `estuda-ai-meus-dados-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert('Falha ao exportar dados.');
    } finally {
      setExportando(false);
    }
  };

  const handleExcluirContaDefinitiva = async () => {
    if (confirmInput.trim().toUpperCase() !== 'EXCLUIR') return;
    try {
      setExcluindo(true);
      await excluirContaLGPD();
    } catch (err) {
      console.error(err);
      alert('Falha ao excluir a conta. Faça login novamente para reautenticar a exclusão.');
      setExcluindo(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Configurações da Conta
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Gerencie suas informações acadêmicas, visualize estatísticas e controle sua privacidade sob a LGPD.
        </p>
      </div>

      {/* 1. Academic Profile Information */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Perfil Universitário
            </h2>
            <p className="text-xs text-slate-500">
              Personalize seu nome, curso e período para adaptar os prompts do tutor
            </p>
          </div>
        </div>

        <form onSubmit={handleSalvarPerfil} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Nome Completo *
              </label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                E-mail (Google)
              </label>
              <input
                type="text"
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-400 text-sm cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span>Instituição de Ensino *</span>
              </label>
              <input
                type="text"
                required
                placeholder="Ex: USP, UFRJ, PUC, Unicamp, Mackenzie..."
                value={instituicao}
                onChange={(e) => setInstituicao(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span>Curso de Graduação *</span>
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Engenharia Civil, Direito, Medicina, Administração..."
                value={curso}
                onChange={(e) => setCurso(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Área do Curso *
              </label>
              <select
                value={areaCurso}
                onChange={(e) => setAreaCurso(e.target.value as AreaCurso)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {AREAS_CURSO.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Semestre Atual (1 a 12) *
              </label>
              <select
                value={semestre}
                onChange={(e) => setSemestre(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((num) => (
                  <option key={num} value={String(num)}>
                    {num}º Semestre / Período
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span>Meta de Horas Complementares do Curso *</span>
              </label>
              <input
                type="number"
                min="1"
                required
                placeholder="Ex: 120"
                value={metaHorasComplementares}
                onChange={(e) =>
                  setMetaHorasComplementares(e.target.value === '' ? '' : Number(e.target.value))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Horas que Já Possui (Iniciais)</span>
              </label>
              <input
                type="number"
                min="0"
                placeholder="Ex: 20"
                value={horasIniciais}
                onChange={(e) =>
                  setHorasIniciais(e.target.value === '' ? '' : Number(e.target.value))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            {/* Plano Atual */}
            <div className="sm:col-span-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white">Plano de Acesso</span>
                <p className="text-[11px] text-slate-500">Acesso completo para alunos universitários do Brasil</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 text-xs font-bold border border-purple-200 dark:border-purple-800">
                {profile?.plano || 'Grátis'}
              </span>
            </div>

            <div className="sm:col-span-2 p-4 rounded-2xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900/50">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <Target className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <span>Meta Semanal de Horas Complementares</span>
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Defina quantas horas semanais você planeja dedicar a cursos livres e atividades complementares.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative w-32">
                    <input
                      type="number"
                      min="1"
                      max="80"
                      step="1"
                      required
                      placeholder="Ex: 5"
                      value={metaHorasSemanais}
                      onChange={(e) => setMetaHorasSemanais(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full px-3 py-2 pr-12 rounded-xl border border-purple-200 dark:border-purple-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 text-right"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 pointer-events-none">
                      h/sem
                    </span>
                  </div>

                  <div className="hidden sm:flex items-center gap-1 text-[11px] font-semibold text-purple-700 dark:text-purple-300">
                    {[3, 5, 10].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setMetaHorasSemanais(h)}
                        className={`px-2 py-1 rounded-lg border transition-colors cursor-pointer ${
                          metaHorasSemanais === h
                            ? 'bg-purple-600 text-white border-purple-600'
                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-purple-200 dark:border-purple-800/80 hover:bg-purple-50'
                        }`}
                      >
                        {h}h
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {salvoSucesso ? (
              <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>Dados atualizados com sucesso!</span>
              </span>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={salvando}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{salvando ? 'Salvando...' : 'Salvar Alterações'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* 2. Usage and Academic Learning Stats */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Estatísticas & Limites de IA
            </h2>
            <p className="text-xs text-slate-500">
              Acompanhamento de uso mensal do tutor e tópicos em desenvolvimento
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Mensagens este mês */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1">
            <span className="text-xs text-slate-500">Uso Mensal do Tutor</span>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {stats?.contagemUsoMensal || 0}{' '}
              <span className="text-xs font-normal text-slate-400">/ 100 mensagens</span>
            </div>
            <p className="text-[10px] text-slate-400">Renova todo dia 1º</p>
          </div>

          {/* Tópicos com Erro */}
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/60 space-y-1">
            <span className="text-xs text-rose-700 dark:text-rose-400 font-semibold">
              Tópicos com Erro
            </span>
            <div className="text-2xl font-extrabold text-rose-800 dark:text-rose-300">
              {stats?.topicosComErro?.length || 0}
            </div>
            <p className="text-[10px] text-rose-600 dark:text-rose-400">
              Foco prioritário em simulados
            </p>
          </div>

          {/* Tópicos Dominados */}
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/60 space-y-1">
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
              Tópicos Dominados
            </span>
            <div className="text-2xl font-extrabold text-emerald-800 dark:text-emerald-300">
              {stats?.topicosDominados?.length || 0}
            </div>
            <p className="text-[10px] text-emerald-600 dark:text-emerald-400">
              Acertos em treinos e cards
            </p>
          </div>
        </div>

        {stats?.topicosComErro && stats.topicosComErro.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Tópicos que precisam de atenção:
            </span>
            <div className="flex flex-wrap gap-2">
              {stats.topicosComErro.map((topico, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-200 text-xs font-medium"
                >
                  {topico}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Notificações Push & Firebase Cloud Messaging (FCM) */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Notificações Push (Firebase Cloud Messaging)</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                  FCM v1
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Receba alertas automáticos no dispositivo sobre próximas provas e momentos de revisão
              </p>
            </div>
          </div>

          {/* Permissão status badge */}
          {permission === 'granted' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              Push Habilitado
            </span>
          ) : permission === 'denied' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 text-xs font-semibold">
              Bloqueado no Navegador
            </span>
          ) : (
            <button
              onClick={requestPushPermission}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Ativar Push Agora</span>
            </button>
          )}
        </div>

        {/* Informações do status de registro */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 font-medium">
              <Smartphone className="w-4 h-4 text-indigo-500" />
              <span>Status do Registro FCM no Navegador:</span>
              <strong className={permission === 'granted' ? 'text-emerald-600' : 'text-amber-600'}>
                {permission === 'granted'
                  ? 'Dispositivo conectado e recebendo alertas'
                  : 'Aguardando autorização de notificações'}
              </strong>
            </div>

            {permission !== 'granted' && (
              <button
                onClick={requestPushPermission}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline text-left cursor-pointer"
              >
                Solicitar permissão no navegador &rarr;
              </button>
            )}
          </div>

          {fcmToken && (
            <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-3 text-xs">
              <div className="truncate text-slate-400 font-mono text-[11px] max-w-sm sm:max-w-md">
                Token: <span className="text-slate-600 dark:text-slate-300">{fcmToken}</span>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(fcmToken);
                  setCopiedToken(true);
                  setTimeout(() => setCopiedToken(false), 2000);
                }}
                className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 text-[11px] font-medium transition-colors cursor-pointer"
              >
                {copiedToken ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                <span>{copiedToken ? 'Copiado!' : 'Copiar Token'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Preferências de Notificação */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
            Tipos de Alerta Automático
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Lembretes de Provas */}
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-900 dark:text-white cursor-pointer select-none">
                    Próximas Provas
                  </label>
                  <input
                    type="checkbox"
                    checked={preferences.notificarProvas}
                    onChange={(e) => updatePreferences({ notificarProvas: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Alertas em 7 dias, 3 dias e na véspera de cada prova registrada.
                </p>
              </div>
            </div>

            {/* Momentos de Revisão */}
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Brain className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-900 dark:text-white cursor-pointer select-none">
                    Momentos de Revisão (SM-2)
                  </label>
                  <input
                    type="checkbox"
                    checked={preferences.notificarRevisoes}
                    onChange={(e) => updatePreferences({ notificarRevisoes: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Lembrete quando flashcards atingirem a data de repetição espaçada.
                </p>
              </div>
            </div>
          </div>

          {/* Som de notificação */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center">
                {preferences.somHabilitado ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  Efeito Sonoro de Estudo
                </span>
                <span className="text-[11px] text-slate-500">
                  Tocar um sinal sonoro harmônico ao receber novas notificações
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.somHabilitado}
              onChange={(e) => updatePreferences({ somHabilitado: e.target.checked })}
              className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
            />
          </div>
        </div>

        {/* Botões de Teste Instantâneo */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
              Simular Envio de Notificações Push
            </span>
            <span className="text-[11px] text-slate-500">
              Dispare um teste agora para experimentar o som, toast em primeiro plano e push no navegador
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                setTestandoTipo('prova');
                await testarNotificacao('prova');
                setTimeout(() => setTestandoTipo(null), 1500);
              }}
              disabled={testandoTipo !== null}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/80 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-bold border border-rose-200 dark:border-rose-900 transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>{testandoTipo === 'prova' ? 'Disparando...' : 'Testar Alerta de Prova'}</span>
            </button>

            <button
              onClick={async () => {
                setTestandoTipo('revisao');
                await testarNotificacao('revisao');
                setTimeout(() => setTestandoTipo(null), 1500);
              }}
              disabled={testandoTipo !== null}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/80 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 text-xs font-bold border border-indigo-200 dark:border-indigo-900 transition-colors cursor-pointer"
            >
              <Brain className="w-3.5 h-3.5" />
              <span>{testandoTipo === 'revisao' ? 'Disparando...' : 'Testar Alerta de Revisão'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. LGPD & Privacy Section */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 shadow-xs space-y-6">
        <div className="flex items-center gap-3 border-b border-rose-100 dark:border-rose-900/40 pb-4">
          <div className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Privacidade & LGPD (Lei Geral de Proteção de Dados)
            </h2>
            <p className="text-xs text-slate-500">
              Você é o único dono dos seus dados. Exporte seus arquivos ou exclua tudo em definitivo.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <div>
            <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
              Exportar Todos os Meus Dados
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Baixe um arquivo JSON com todas as suas disciplinas, materiais, flashcards e notas.
            </p>
          </div>
          <button
            onClick={handleExportarDadosLGPD}
            disabled={exportando}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{exportando ? 'Exportando...' : 'Exportar JSON'}</span>
          </button>
        </div>

        {/* Danger zone: Delete account */}
        <div className="p-4 rounded-2xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-xs sm:text-sm text-rose-900 dark:text-rose-200">
              Excluir Conta e Todos os Dados
            </h3>
            <p className="text-xs text-rose-700 dark:text-rose-400 mt-0.5">
              Ação irreversível. Remove todas as disciplinas, materiais, histórico do tutor e flashcards da nossa base.
            </p>
          </div>
          <button
            onClick={() => setShowConfirmDelete(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Excluir Conta</span>
          </button>
        </div>
      </div>

      {/* Confirmation Modal for LGPD Deletion */}
      {showConfirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-2xl border border-rose-300 dark:border-rose-800 space-y-5">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Exclusão Definitiva (LGPD)
              </h3>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Esta ação excluirá <strong>permanentemente</strong> sua conta e todas as disciplinas, materiais, resumos e flashcards associados. Não é possível recuperar os dados depois.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Digite <span className="text-rose-600">EXCLUIR</span> para confirmar:
              </label>
              <input
                type="text"
                value={confirmInput}
                onChange={(e) => setConfirmInput(e.target.value)}
                placeholder="EXCLUIR"
                className="w-full px-3.5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 font-mono text-center tracking-widest"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowConfirmDelete(false);
                  setConfirmInput('');
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={confirmInput.trim().toUpperCase() !== 'EXCLUIR' || excluindo}
                onClick={handleExcluirContaDefinitiva}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition-all disabled:opacity-40 flex items-center gap-2 cursor-pointer"
              >
                {excluindo ? 'Excluindo tudo...' : 'Confirmar e Excluir Tudo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
