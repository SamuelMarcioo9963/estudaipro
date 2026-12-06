import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  BookOpen,
  Calendar,
  Layers,
  Sparkles,
  ArrowRight,
  GraduationCap,
  Clock,
  AlertCircle,
  FolderOpen,
  Trash2,
  ChevronRight,
  Flame,
  CheckCircle2,
  Circle,
  CalendarCheck,
  ListTodo,
  RefreshCw,
  Target,
  BrainCircuit,
  Lightbulb,
  Check,
  PieChart as PieChartIcon,
  Bell,
  WifiOff,
  Pencil,
  Archive,
  Award,
  CheckSquare,
  Square,
  ChevronDown,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';
import {
  collection,
  getDocs,
  addDoc,
  doc,
  getDoc,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import {
  Disciplina,
  Prova,
  Flashcard,
  PlanoEstudoSemanal,
  Periodo,
} from '../types';
import { ExportGoogleCalendarModal } from '../components/ExportGoogleCalendarModal';
import { GamificacaoProgressoCard } from '../components/GamificacaoProgressoCard';
import {
  saveOfflineDisciplinas,
  saveOfflineFlashcards,
  getOfflineDisciplinas,
  getOfflineFlashcards,
  useOnlineStatus,
} from '../utils/offlineStorage';
import { useLixeira } from '../contexts/LixeiraContext';

interface DashboardViewProps {
  onSelectDisciplina: (disciplina: Disciplina) => void;
  onNavigateToCalendar: () => void;
  onNavigateToCursos?: () => void;
  onStartReviewCards: (cards: Flashcard[]) => void;
}

const PALETA_CORES = [
  { nome: 'Roxo Estuda', bg: 'bg-purple-600', text: 'text-purple-600', border: 'border-purple-500', hex: '#9333ea' },
  { nome: 'Índigo', bg: 'bg-indigo-600', text: 'text-indigo-600', border: 'border-indigo-500', hex: '#4f46e5' },
  { nome: 'Violeta', bg: 'bg-violet-600', text: 'text-violet-600', border: 'border-violet-500', hex: '#7c3aed' },
  { nome: 'Esmeralda', bg: 'bg-emerald-600', text: 'text-emerald-600', border: 'border-emerald-500', hex: '#059669' },
  { nome: 'Ciano', bg: 'bg-cyan-600', text: 'text-cyan-600', border: 'border-cyan-500', hex: '#0891b2' },
  { nome: 'Âmbar', bg: 'bg-amber-600', text: 'text-amber-600', border: 'border-amber-500', hex: '#d97706' },
  { nome: 'Rosa', bg: 'bg-rose-600', text: 'text-rose-600', border: 'border-rose-500', hex: '#e11d48' },
  { nome: 'Azul Céu', bg: 'bg-sky-600', text: 'text-sky-600', border: 'border-sky-500', hex: '#0284c7' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  onSelectDisciplina,
  onNavigateToCalendar,
  onNavigateToCursos,
  onStartReviewCards,
}) => {
  const { user, profile, stats, adicionarXpEstudo } = useAuth();
  const { moverParaLixeira } = useLixeira();
  const { permission, requestPushPermission, verificarAlertasEstudo } = useNotifications();
  const { isOffline, justReconnected } = useOnlineStatus();

  // Dados principais
  const [disciplinas, setDisciplinas] = useState<Disciplina[]>([]);
  const [provasGerais, setProvasGerais] = useState<Prova[]>([]);
  const [cardsParaRevisar, setCardsParaRevisar] = useState<Flashcard[]>([]);
  const [todosCards, setTodosCards] = useState<Flashcard[]>([]);
  const [totalMateriais, setTotalMateriais] = useState(0);
  const [totalHorasCertificados, setTotalHorasCertificados] = useState(0);
  const [loading, setLoading] = useState(true);

  // Períodos acadêmicos (users/{uid}/periodos)
  const [periodos, setPeriodos] = useState<Periodo[]>([]);
  const [periodoAtual, setPeriodoAtual] = useState<Periodo | null>(null);
  const [periodoSelecionadoId, setPeriodoSelecionadoId] = useState<string>('');

  // Modais de Períodos
  const [showEncerrarPeriodoModal, setShowEncerrarPeriodoModal] = useState(false);
  const [showRenomearPeriodoModal, setShowRenomearPeriodoModal] = useState(false);
  const [novoPeriodoNome, setNovoPeriodoNome] = useState('');
  const [novoPeriodoInicio, setNovoPeriodoInicio] = useState('');
  const [novoPeriodoFim, setNovoPeriodoFim] = useState('');
  const [disciplinasQueContinuam, setDisciplinasQueContinuam] = useState<string[]>([]);
  const [processandoEncerramento, setProcessandoEncerramento] = useState(false);
  const [periodoRenomeandoNome, setPeriodoRenomeandoNome] = useState('');
  const [salvandoRenomeacao, setSalvandoRenomeacao] = useState(false);

  // Plano Semanal do Agente Organizador
  const [planoSemanal, setPlanoSemanal] = useState<PlanoEstudoSemanal | null>(null);
  const [gerandoPlano, setGerandoPlano] = useState(false);
  const [diaSelecionadoIdx, setDiaSelecionadoIdx] = useState(0);
  const [mostrarDicas, setMostrarDicas] = useState(false);
  const [showCalendarExportModal, setShowCalendarExportModal] = useState(false);

  // Modal nova disciplina state
  const [modalAberta, setModalAberta] = useState(false);
  const [novaNome, setNovaNome] = useState('');
  const [novoProfessor, setNovoProfessor] = useState('');
  const [corSelecionada, setCorSelecionada] = useState(PALETA_CORES[0].hex);
  const [periodoNovaDisciplinaId, setPeriodoNovaDisciplinaId] = useState('');
  const [salvandoDisciplina, setSalvandoDisciplina] = useState(false);

  const carregarDados = async () => {
    if (!user) return;
    setLoading(true);
    const uid = user.uid;

    try {
      // 1. Carregar Períodos (users/{uid}/periodos)
      const periodosSnap = await getDocs(collection(db, 'users', uid, 'periodos'));
      let pList: Periodo[] = [];

      if (periodosSnap.empty) {
        // Criar o primeiro "Período atual" por padrão conforme requisito
        const agora = new Date().toISOString();
        const novoPeriodoRef = await addDoc(collection(db, 'users', uid, 'periodos'), {
          nome: 'Período atual',
          atual: true,
          dataInicio: agora.split('T')[0],
          criadoEm: agora,
        });
        const pCriado: Periodo = {
          id: novoPeriodoRef.id,
          nome: 'Período atual',
          atual: true,
          dataInicio: agora.split('T')[0],
          criadoEm: agora,
        };
        pList = [pCriado];
      } else {
        periodosSnap.docs.forEach((docSnap) => {
          const d = docSnap.data();
          pList.push({
            id: docSnap.id,
            nome: d.nome || 'Período',
            dataInicio: d.dataInicio,
            dataFim: d.dataFim,
            atual: d.atual ?? false,
            criadoEm: d.criadoEm || '',
          });
        });

        // Ordenar decrescente pelo criadoEm
        pList.sort((a, b) => {
          if (a.atual) return -1;
          if (b.atual) return 1;
          return (b.criadoEm || '').localeCompare(a.criadoEm || '');
        });
      }

      setPeriodos(pList);
      const atual = pList.find((p) => p.atual) || pList[0];
      setPeriodoAtual(atual || null);
      if (!periodoSelecionadoId) {
        setPeriodoSelecionadoId(atual ? atual.id : '');
      }

      // 2. Carregar Disciplinas
      const discSnap = await getDocs(collection(db, 'users', uid, 'disciplinas'));
      const discList: Disciplina[] = [];

      for (const d of discSnap.docs) {
        const data = d.data();
        if (data.excluidoEm) continue;
        let pId = data.periodoId;
        let pNome = data.periodo;

        // Se a disciplina não tem período cadastrado, atribuir ao "Período atual"
        if (!pId && atual) {
          pId = atual.id;
          pNome = atual.nome;
          try {
            await updateDoc(doc(db, 'users', uid, 'disciplinas', d.id), {
              periodoId: pId,
              periodo: pNome,
            });
          } catch (e) {
            console.warn('Erro ao atualizar periodoId da disciplina:', e);
          }
        }

        discList.push({
          id: d.id,
          nome: data.nome,
          professor: data.professor || '',
          cor: data.cor || '#9333ea',
          periodo: pNome || atual?.nome || 'Período atual',
          periodoId: pId || atual?.id,
          criadaEm: data.criadaEm || data.createdAt,
          createdAt: data.createdAt,
        });
      }

      setDisciplinas(discList);

      // 3. Carregar materiais, provas e histórico de flashcards de cada disciplina
      let matCount = 0;
      const todasProvas: Prova[] = [];
      const todosCardsList: Flashcard[] = [];
      const cardsHojeList: Flashcard[] = [];
      const hoje = new Date().toISOString().split('T')[0];

      for (const disc of discList) {
        // Materiais
        const matSnap = await getDocs(collection(db, 'users', uid, 'disciplinas', disc.id, 'materiais'));
        const matsNaoExcluidos = matSnap.docs.filter((m) => !m.data().excluidoEm);
        matCount += matsNaoExcluidos.length;

        // Provas
        const provasSnap = await getDocs(collection(db, 'users', uid, 'disciplinas', disc.id, 'provas'));
        provasSnap.docs
          .filter((p) => !p.data().excluidoEm)
          .forEach((p) => {
            todasProvas.push({
              id: p.id,
              disciplinaId: disc.id,
              disciplinaNome: disc.nome,
              disciplinaCor: disc.cor,
              periodoId: disc.periodoId,
              ...(p.data() as Omit<Prova, 'id' | 'disciplinaId'>),
            });
          });

        // Flashcards
        const cardsSnap = await getDocs(collection(db, 'users', uid, 'disciplinas', disc.id, 'cards'));
        cardsSnap.docs
          .filter((c) => !c.data().excluidoEm)
          .forEach((c) => {
            const cardData = c.data() as Omit<Flashcard, 'id' | 'disciplinaId'>;
            const cardCompleto: Flashcard = {
              id: c.id,
              disciplinaId: disc.id,
              ...cardData,
            };
            todosCardsList.push(cardCompleto);

            const dataRevisao = (cardData.proximaRevisao || '').split('T')[0];
            if (dataRevisao <= hoje) {
              cardsHojeList.push(cardCompleto);
            }
          });
      }

      todasProvas.sort((a, b) => (a.data > b.data ? 1 : -1));
      setProvasGerais(todasProvas);
      setCardsParaRevisar(cardsHojeList);
      setTodosCards(todosCardsList);
      setTotalMateriais(matCount);

      // 4. Carregar certificados do aluno para somar horas complementares reais
      try {
        const certSnap = await getDocs(collection(db, 'users', uid, 'certificados'));
        let somaHoras = 0;
        certSnap.forEach((cDoc) => {
          const cData = cDoc.data();
          somaHoras += Number(cData.horasComplementares || cData.horas) || 0;
        });
        setTotalHorasCertificados(somaHoras);
      } catch (errCert) {
        console.warn('Erro ao carregar certificados:', errCert);
      }

      // Salvar snapshot em cache offline local para uso sem internet
      saveOfflineDisciplinas(uid, discList);
      saveOfflineFlashcards(uid, todosCardsList);

      // 5. Carregar Plano de Estudos Semanal persistido
      const planoDocRef = doc(db, 'users', uid, 'perfil', 'plano');
      const planoSnap = await getDoc(planoDocRef);
      if (planoSnap.exists()) {
        setPlanoSemanal(planoSnap.data() as PlanoEstudoSemanal);
      }

      // 6. Alertas push de estudo
      verificarAlertasEstudo(todasProvas, cardsHojeList);
    } catch (error) {
      console.warn('[DashboardView] Carregando dados a partir do cache offline local...', error);
      const offlineDiscs = getOfflineDisciplinas(uid);
      const offlineCards = getOfflineFlashcards(uid);
      if (offlineDiscs.length > 0 || offlineCards.length > 0) {
        setDisciplinas(offlineDiscs);
        setTodosCards(offlineCards);
        const hoje = new Date().toISOString().split('T')[0];
        const cardsHoje = offlineCards.filter((c) => (c.proximaRevisao || '').split('T')[0] <= hoje);
        setCardsParaRevisar(cardsHoje);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, [user]);

  // Recarregar dados automaticamente assim que a conexão de internet retornar
  useEffect(() => {
    if (justReconnected) {
      carregarDados();
    }
  }, [justReconnected]);

  // Disciplinas filtradas pelo período selecionado
  const disciplinasFiltradas = useMemo(() => {
    if (!periodoSelecionadoId) return disciplinas;
    return disciplinas.filter(
      (d) => d.periodoId === periodoSelecionadoId || d.periodo === periodoAtual?.nome
    );
  }, [disciplinas, periodoSelecionadoId, periodoAtual]);

  // Provas filtradas pelo período selecionado
  const provasFiltradas = useMemo(() => {
    if (!periodoSelecionadoId) return provasGerais;
    const idsDiscs = new Set(disciplinasFiltradas.map((d) => d.id));
    return provasGerais.filter((p) => idsDiscs.has(p.disciplinaId));
  }, [provasGerais, disciplinasFiltradas]);

  // Flashcards da disciplina filtrada
  const cardsParaRevisarFiltrados = useMemo(() => {
    if (!periodoSelecionadoId) return cardsParaRevisar;
    const idsDiscs = new Set(disciplinasFiltradas.map((d) => d.id));
    return cardsParaRevisar.filter((c) => idsDiscs.has(c.disciplinaId));
  }, [cardsParaRevisar, disciplinasFiltradas]);

  // Cálculo de Horas Complementares acumuladas
  const totalHorasAcumuladas = useMemo(() => {
    const horasIniciais = profile?.horasIniciais || 0;
    return horasIniciais + totalHorasCertificados;
  }, [profile, totalHorasCertificados]);

  const metaHorasTotal = profile?.metaHorasComplementares || 100;

  // Gerar Plano Automático com o Agente Organizador
  const handleGerarPlanoAutomatico = async () => {
    if (!user) return;
    try {
      setGerandoPlano(true);

      const disciplinasPayload = disciplinasFiltradas.map((d) => {
        const provasDaMateria = provasGerais.filter((p) => p.disciplinaId === d.id);
        const cardsDaMateria = todosCards.filter((c) => c.disciplinaId === d.id);
        const cardsPendentes = cardsDaMateria.filter((c) => {
          const hoje = new Date().toISOString().split('T')[0];
          return (c.proximaRevisao || '').split('T')[0] <= hoje;
        });

        return {
          id: d.id,
          nome: d.nome,
          professor: d.professor,
          cor: d.cor,
          provas: provasDaMateria.map((p) => ({
            titulo: p.titulo,
            data: p.data,
            topicos: p.topicos,
          })),
          cardsPendentesCount: cardsPendentes.length,
          materiaisCount: totalMateriais,
        };
      });

      const cardsCriticos = todosCards
        .filter((c) => (c.facilidade && c.facilidade < 2.3) || c.intervalo <= 1)
        .map((c) => ({
          topico: c.topico,
          facilidade: c.facilidade || 2.5,
          repeticoes: c.repeticoes || 0,
          proximaRevisao: c.proximaRevisao || new Date().toISOString(),
        }));

      const payload = {
        aluno: {
          nome: profile?.nome,
          curso: profile?.curso,
          semestre: profile?.semestre,
        },
        disciplinas: disciplinasPayload,
        historicoFlashcards: {
          totalCards: todosCards.length,
          cardsPendentesHoje: cardsParaRevisarFiltrados.length,
          cardsCriticos,
        },
        topicosComErro: stats?.topicosComErro || [],
        topicosDominados: stats?.topicosDominados || [],
      };

      const res = await fetch('/api/organizador', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error('Falha ao gerar plano no servidor.');
      }

      const planoGerado: PlanoEstudoSemanal = await res.json();
      planoGerado.updatedAt = new Date().toISOString();

      const planoDocRef = doc(db, 'users', user.uid, 'perfil', 'plano');
      await setDoc(planoDocRef, planoGerado);

      setPlanoSemanal(planoGerado);
      setDiaSelecionadoIdx(0);
    } catch (err: any) {
      console.error(err);
      alert('Não foi possível gerar o plano de estudos automático. Tente novamente.');
    } finally {
      setGerandoPlano(false);
    }
  };

  const handleToggleTarefaConcluida = async (diaIdx: number, tarefaIdx: number) => {
    if (!user || !planoSemanal) return;

    try {
      const novoPlano: PlanoEstudoSemanal = JSON.parse(JSON.stringify(planoSemanal));
      if (novoPlano.semana[diaIdx]?.tarefas[tarefaIdx]) {
        const atual = !!novoPlano.semana[diaIdx].tarefas[tarefaIdx].concluida;
        novoPlano.semana[diaIdx].tarefas[tarefaIdx].concluida = !atual;

        setPlanoSemanal(novoPlano);

        const planoDocRef = doc(db, 'users', user.uid, 'perfil', 'plano');
        await updateDoc(planoDocRef, { semana: novoPlano.semana });

        if (!atual) {
          await adicionarXpEstudo(20, 'Tarefa de estudo concluída', true);
        }
      }
    } catch (err) {
      console.error('Erro ao atualizar tarefa:', err);
    }
  };

  // Abrir modal de criação de disciplina
  const handleAbrirNovaDisciplina = () => {
    setPeriodoNovaDisciplinaId(periodoAtual?.id || '');
    setModalAberta(true);
  };

  const handleCriarDisciplina = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !novaNome.trim()) return;

    try {
      setSalvandoDisciplina(true);
      const agora = new Date().toISOString();
      const pAlvo = periodos.find((p) => p.id === periodoNovaDisciplinaId) || periodoAtual;
      const periodoFinalNome = pAlvo?.nome || 'Período atual';
      const periodoFinalId = pAlvo?.id || '';

      const docRef = await addDoc(collection(db, 'users', user.uid, 'disciplinas'), {
        nome: novaNome.trim(),
        professor: novoProfessor.trim(),
        cor: corSelecionada,
        periodo: periodoFinalNome,
        periodoId: periodoFinalId,
        criadaEm: agora,
        createdAt: agora,
      });

      const novaDisc: Disciplina = {
        id: docRef.id,
        nome: novaNome.trim(),
        professor: novoProfessor.trim(),
        cor: corSelecionada,
        periodo: periodoFinalNome,
        periodoId: periodoFinalId,
        criadaEm: agora,
        createdAt: agora,
      };

      setDisciplinas((prev) => [...prev, novaDisc]);
      setNovaNome('');
      setNovoProfessor('');
      setModalAberta(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/disciplinas`);
    } finally {
      setSalvandoDisciplina(false);
    }
  };

  // Renomear período
  const handleRenomearPeriodoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !periodoAtual || !periodoRenomeandoNome.trim()) return;

    try {
      setSalvandoRenomeacao(true);
      const novoNome = periodoRenomeandoNome.trim();
      await updateDoc(doc(db, 'users', user.uid, 'periodos', periodoAtual.id), {
        nome: novoNome,
      });

      // Atualizar disciplinas vinculadas a este período
      for (const disc of disciplinas) {
        if (disc.periodoId === periodoAtual.id) {
          await updateDoc(doc(db, 'users', user.uid, 'disciplinas', disc.id), {
            periodo: novoNome,
          });
        }
      }

      setPeriodos((prev) =>
        prev.map((p) => (p.id === periodoAtual.id ? { ...p, nome: novoNome } : p))
      );
      setPeriodoAtual((prev) => (prev ? { ...prev, nome: novoNome } : null));
      setDisciplinas((prev) =>
        prev.map((d) => (d.periodoId === periodoAtual.id ? { ...d, periodo: novoNome } : d))
      );
      setShowRenomearPeriodoModal(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/periodos/${periodoAtual.id}`);
    } finally {
      setSalvandoRenomeacao(false);
    }
  };

  // Encerrar período atual e começar o próximo
  const handleEncerrarPeriodoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !novoPeriodoNome.trim()) return;

    try {
      setProcessandoEncerramento(true);
      const agora = new Date().toISOString();

      // 1. Arquivar período atual (atual = false)
      if (periodoAtual) {
        await updateDoc(doc(db, 'users', user.uid, 'periodos', periodoAtual.id), {
          atual: false,
          dataFim: novoPeriodoInicio || agora.split('T')[0],
        });
      }

      // 2. Criar novo período (atual = true)
      const novoDocRef = await addDoc(collection(db, 'users', user.uid, 'periodos'), {
        nome: novoPeriodoNome.trim(),
        dataInicio: novoPeriodoInicio || agora.split('T')[0],
        dataFim: novoPeriodoFim || '',
        atual: true,
        criadoEm: agora,
      });

      const novoPeriodoObj: Periodo = {
        id: novoDocRef.id,
        nome: novoPeriodoNome.trim(),
        dataInicio: novoPeriodoInicio || agora.split('T')[0],
        dataFim: novoPeriodoFim || '',
        atual: true,
        criadoEm: agora,
      };

      // 3. Replicar disciplinas que continuam
      const novasDisciplinasCriadas: Disciplina[] = [];
      for (const discId of disciplinasQueContinuam) {
        const discOriginal = disciplinas.find((d) => d.id === discId);
        if (discOriginal) {
          const docRefDisc = await addDoc(collection(db, 'users', user.uid, 'disciplinas'), {
            nome: discOriginal.nome,
            professor: discOriginal.professor,
            cor: discOriginal.cor,
            periodo: novoPeriodoObj.nome,
            periodoId: novoPeriodoObj.id,
            criadaEm: agora,
            createdAt: agora,
          });

          novasDisciplinasCriadas.push({
            id: docRefDisc.id,
            nome: discOriginal.nome,
            professor: discOriginal.professor,
            cor: discOriginal.cor,
            periodo: novoPeriodoObj.nome,
            periodoId: novoPeriodoObj.id,
            criadaEm: agora,
            createdAt: agora,
          });
        }
      }

      // Atualizar estados locais
      setPeriodos((prev) => [
        novoPeriodoObj,
        ...prev.map((p) => (p.id === periodoAtual?.id ? { ...p, atual: false } : p)),
      ]);
      setPeriodoAtual(novoPeriodoObj);
      setPeriodoSelecionadoId(novoPeriodoObj.id);
      setDisciplinas((prev) => [...prev, ...novasDisciplinasCriadas]);

      setShowEncerrarPeriodoModal(false);
      setNovoPeriodoNome('');
      setNovoPeriodoInicio('');
      setNovoPeriodoFim('');
      setDisciplinasQueContinuam([]);
      alert(`Parabéns! O período foi encerrado e o "${novoPeriodoObj.nome}" já está ativo.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/periodos`);
    } finally {
      setProcessandoEncerramento(false);
    }
  };

  const calcularDiasRestantes = (dataIso: string) => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const dataAlvo = new Date(dataIso + 'T00:00:00');
    return Math.ceil((dataAlvo.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
  };

  const topicosDominados = stats?.topicosDominados || [];
  const topicosComErro = stats?.topicosComErro || [];
  const totalTopicosRegistrados = topicosDominados.length + topicosComErro.length;
  const taxaAproveitamento = totalTopicosRegistrados > 0
    ? Math.round((topicosDominados.length / totalTopicosRegistrados) * 100)
    : 0;

  const dadosGraficoRosca = totalTopicosRegistrados > 0
    ? [
        { name: 'Tópicos Dominados', value: topicosDominados.length, color: '#10b981' },
        { name: 'Tópicos com Erro', value: topicosComErro.length, color: '#f43f5e' },
      ]
    : [
        { name: 'Sem registros ainda', value: 1, color: '#94a3b8' },
      ];

  const nomeAluno = profile?.nome?.split(' ')[0] || user?.displayName?.split(' ')[0] || 'Estudante';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-200">
      {/* ========================================================================= */}
      {/* 1. SELETOR DE PERÍODO ACADÊMICO NO TOPO (users/{uid}/periodos) */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="flex items-center gap-2">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block leading-none">
                Período Selecionado
              </span>
              <div className="flex items-center gap-2 mt-1">
                <select
                  value={periodoSelecionadoId}
                  onChange={(e) => setPeriodoSelecionadoId(e.target.value)}
                  className="text-sm font-black text-slate-900 dark:text-white bg-transparent border-none focus:outline-none focus:ring-0 cursor-pointer pr-6 py-0"
                >
                  {periodos.map((p) => (
                    <option key={p.id} value={p.id} className="text-slate-900 bg-white dark:bg-slate-900">
                      {p.nome} {p.atual ? '★ (Atual)' : '(Arquivado)'}
                    </option>
                  ))}
                </select>
                {periodoAtual && periodoSelecionadoId === periodoAtual.id && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                    Atual
                  </span>
                )}
              </div>
            </div>

            {/* Botão de Renomear Período Atual */}
            {periodoAtual && (
              <button
                onClick={() => {
                  setPeriodoRenomeandoNome(periodoAtual.nome);
                  setShowRenomearPeriodoModal(true);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/50 transition-colors cursor-pointer"
                title="Renomear período atual"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Botão Encerrar Período e Começar o Próximo */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setNovoPeriodoNome('');
              setDisciplinasQueContinuam([]);
              setShowEncerrarPeriodoModal(true);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            title="Arquiva o período atual e abre o próximo semestre"
          >
            <Archive className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
            <span>Encerrar período e começar o próximo</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. CABEÇALHO DO PAINEL: "Olá, [nome]" com "O que você vai estudar hoje?" */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-purple-900 via-indigo-950 to-slate-900 text-white shadow-xl relative overflow-hidden">
        {/* Glow effects */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/30 text-xs font-semibold">
            <GraduationCap className="w-3.5 h-3.5 text-purple-300" />
            <span>{profile?.curso || 'Graduação'} • {periodoAtual?.nome || 'Semestre Atual'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Olá, {nomeAluno}! 🎓
          </h1>
          <p className="text-purple-200 text-sm font-semibold">
            O que você vai estudar hoje?
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <button
            onClick={handleAbrirNovaDisciplina}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Disciplina</span>
          </button>
        </div>
      </div>

      {/* Push Notification Opt-in Banner */}
      {permission !== 'granted' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-purple-50 via-indigo-50 to-sky-50 dark:from-purple-950/40 dark:via-indigo-950/40 dark:to-slate-900/40 border border-purple-200 dark:border-purple-800/60 shadow-xs">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-purple-600/30">
              <Bell className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Ative Notificações Push para Provas e Revisões</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300">
                  FCM Alertas
                </span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Receba alertas antecipados no computador ou celular sobre provas se aproximando e momentos de revisar flashcards.
              </p>
            </div>
          </div>

          <button
            onClick={requestPushPermission}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md shadow-purple-600/20 shrink-0 transition-all cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            <span>Ativar Alertas Push</span>
          </button>
        </div>
      )}

      {/* Offline Status Banner */}
      {isOffline && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-3xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 shadow-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/20">
              <WifiOff className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <span>Modo Offline Ativo</span>
              </h3>
              <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                Você pode revisar seus flashcards normalmente mesmo sem internet. Suas respostas SM-2 e XP acumulado estão protegidos no cache local.
              </p>
            </div>
          </div>
          {cardsParaRevisarFiltrados.length > 0 && (
            <button
              onClick={() => onStartReviewCards(cardsParaRevisarFiltrados)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-md shadow-amber-600/20 shrink-0 transition-all cursor-pointer"
            >
              <span>Revisar {cardsParaRevisarFiltrados.length} Cards Offline</span>
            </button>
          )}
        </div>
      )}

      {/* Gamification Progress Bar */}
      <GamificacaoProgressoCard
        stats={stats}
        onOpenReviews={() => {
          if (cardsParaRevisarFiltrados.length > 0) {
            onStartReviewCards(cardsParaRevisarFiltrados);
          } else if (todosCards.length > 0) {
            onStartReviewCards(todosCards.slice(0, 10));
          }
        }}
      />

      {/* ========================================================================= */}
      {/* 3. OS 4 CARDS CLICÁVEIS DO PAINEL */}
      {/* 1. Disciplinas (rola até "Suas disciplinas") */}
      {/* 2. Provas (abre o Calendário) */}
      {/* 3. Revisar hoje (abre a revisão de flashcards) */}
      {/* 4. Horas complementares ("X de Y h", abre Cursos/Meus cursos) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Disciplinas */}
        <div
          onClick={() => {
            const el = document.getElementById('secao-suas-disciplinas');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
          className="group p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-700 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
          title="Ver suas disciplinas cadastradas"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
              Disciplinas
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <FolderOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {disciplinasFiltradas.length}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
              <span>matérias no período</span>
              <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </p>
          </div>
        </div>

        {/* Card 2: Provas (abre o Calendário) */}
        <div
          onClick={onNavigateToCalendar}
          className="group p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-300 dark:hover:border-sky-700 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
          title="Abrir o calendário de provas"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
              Provas
            </span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {provasFiltradas.length}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
              <span>ver no Calendário</span>
              <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </p>
          </div>
        </div>

        {/* Card 3: Revisar hoje (abre a revisão de flashcards) */}
        <div
          onClick={() => {
            if (cardsParaRevisarFiltrados.length > 0) {
              onStartReviewCards(cardsParaRevisarFiltrados);
            } else if (todosCards.length > 0) {
              onStartReviewCards(todosCards.slice(0, 10));
            } else {
              alert('Nenhum flashcard para revisar hoje! Gere flashcards a partir dos materiais da disciplina.');
            }
          }}
          className="group p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-700 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
          title="Iniciar sessão de revisão de flashcards"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
              Revisar hoje
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {cardsParaRevisarFiltrados.length}
              </span>
              {cardsParaRevisarFiltrados.length > 0 && (
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400 inline-flex items-center gap-0.5">
                  Revisar <ArrowRight className="w-3 h-3" />
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              flashcards pendentes
            </p>
          </div>
        </div>

        {/* Card 4: Horas complementares ("X de Y h", abre Cursos / Meus cursos) */}
        <div
          onClick={() => onNavigateToCursos?.()}
          className="group p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
          title="Abrir catálogo de cursos e gerenciar certificados"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
              Horas complementares
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {totalHorasAcumuladas} de {metaHorasTotal} h
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
              <span>abrir Meus cursos</span>
              <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. SEÇÃO: PLANO SEMANAL AUTOMÁTICO (AGENTE ORGANIZADOR DE IA) */}
      {/* ========================================================================= */}
      <section className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-purple-200/80 dark:border-purple-900/60 shadow-md shadow-purple-500/5 space-y-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/5 dark:bg-purple-400/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-purple-500/10 to-indigo-500/10 dark:from-purple-950 dark:to-indigo-950 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 text-xs font-bold">
                <BrainCircuit className="w-3.5 h-3.5 text-purple-500" />
                <span>Agente Organizador de Estudos</span>
              </span>
              {planoSemanal?.updatedAt && (
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  • Atualizado em {new Date(planoSemanal.updatedAt).toLocaleDateString('pt-BR')}
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {planoSemanal?.titulo || 'Plano de Estudos Semanal Automático'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
              {planoSemanal?.resumo ||
                'O agente cruza as datas das suas provas com seu histórico de flashcards para gerar uma rotina de estudos equilibrada com blocos Pomodoro.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {planoSemanal?.dicas && planoSemanal.dicas.length > 0 && (
              <button
                onClick={() => setMostrarDicas(!mostrarDicas)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Dicas de aprendizagem e produtividade"
              >
                <Lightbulb className="w-4 h-4 text-amber-500" />
                <span className="hidden sm:inline">Dicas da IA</span>
              </button>
            )}

            <button
              onClick={handleGerarPlanoAutomatico}
              disabled={gerandoPlano}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all disabled:opacity-50 cursor-pointer"
            >
              {gerandoPlano ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Organizando Semestre...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{planoSemanal ? 'Regenerar com IA' : 'Gerar Meu Plano Automático'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {!planoSemanal ? (
          <div className="p-8 sm:p-12 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto">
              <CalendarCheck className="w-8 h-8" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Seu plano semanal ainda não foi montado
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Clique no botão abaixo para o Agente Organizador analisar suas disciplinas, próximas provas e flashcards pendentes.
              </p>
            </div>
            <button
              onClick={handleGerarPlanoAutomatico}
              disabled={gerandoPlano}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-lg shadow-purple-600/30 transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Gerar Meu Plano de Estudos Semanal</span>
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
              <div className="flex items-center gap-3 md:col-span-2">
                <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                  <Target className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    Estratégia Recomendada:
                  </span>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                    {planoSemanal.estrategiaGeral || 'Distribuição equilibrada por carga e proximidade das avaliações.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-3 pl-4 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-[11px] text-slate-400 block font-semibold">Total Estimado</span>
                  <span className="font-extrabold text-slate-900 dark:text-white text-base">
                    {planoSemanal.totalHorasEstimadas || '12'} horas / sem
                  </span>
                </div>
              </div>
            </div>

            {/* Dicas Expansíveis */}
            {mostrarDicas && planoSemanal.dicas && (
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 space-y-2 text-xs animate-in fade-in duration-200">
                <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200">
                  <Lightbulb className="w-4 h-4 text-amber-600" />
                  <span>Dicas Pedagógicas do Agente</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-amber-800 dark:text-amber-300">
                  {planoSemanal.dicas.map((dica, i) => (
                    <li key={i}>{dica}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Abas dos Dias da Semana */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {planoSemanal.semana.map((diaItem, idx) => {
                const totalTarefas = diaItem.tarefas.length;
                const concluidas = diaItem.tarefas.filter((t) => t.concluida).length;
                const todasConcluidas = totalTarefas > 0 && concluidas === totalTarefas;
                const selecionado = diaSelecionadoIdx === idx;

                return (
                  <button
                    key={idx}
                    onClick={() => setDiaSelecionadoIdx(idx)}
                    className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 cursor-pointer ${
                      selecionado
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                        : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span>{diaItem.dia}</span>
                    {totalTarefas > 0 && (
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
                          selecionado
                            ? 'bg-white/20 text-white'
                            : todasConcluidas
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {concluidas}/{totalTarefas}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tarefas do Dia Selecionado */}
            {planoSemanal.semana[diaSelecionadoIdx] && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      Foco do dia:
                    </span>
                    <span>
                      {planoSemanal.semana[diaSelecionadoIdx].focoPrincipal || 'Revisão e fixação de conceitos'}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  {planoSemanal.semana[diaSelecionadoIdx].tarefas.map((tarefa, tIdx) => (
                    <div
                      key={tIdx}
                      onClick={() => handleToggleTarefaConcluida(diaSelecionadoIdx, tIdx)}
                      className={`p-4 rounded-2xl border transition-all flex items-start sm:items-center justify-between gap-3 text-xs cursor-pointer ${
                        tarefa.concluida
                          ? 'bg-slate-50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 opacity-60'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-700 shadow-xs'
                      }`}
                    >
                      <div className="flex items-start sm:items-center gap-3">
                        <div className="pt-0.5 sm:pt-0 shrink-0 text-purple-600 dark:text-purple-400">
                          {tarefa.concluida ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400" />
                          )}
                        </div>

                        <div className="space-y-0.5">
                          <span
                            className={`font-bold block ${
                              tarefa.concluida
                                ? 'line-through text-slate-400'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {tarefa.acao}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {tarefa.topico} • {tarefa.disciplinaNome}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {tarefa.duracaoEstimada}
                        </span>
                        {tarefa.prioridade === 'alta' && (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-bold">
                            Prioritária
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* 5. GRID DUPLO: "Suas disciplinas" (esquerda) & "Próximas provas" (direita) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Lado Esquerdo: Suas Disciplinas com id para rolagem suave */}
        <div id="secao-suas-disciplinas" className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                Suas disciplinas
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {disciplinasFiltradas.length}{' '}
                {disciplinasFiltradas.length === 1 ? 'matéria ativa' : 'matérias ativas'}{' '}
                no período {periodoAtual?.nome || 'atual'}
              </p>
            </div>

            <button
              onClick={handleAbrirNovaDisciplina}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900/60 font-bold text-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova disciplina</span>
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-40 rounded-2xl bg-slate-200/60 dark:bg-slate-800/60 animate-pulse" />
              ))}
            </div>
          ) : disciplinasFiltradas.length === 0 ? (
            <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto">
                <FolderOpen className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Comece criando uma disciplina
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Organize suas matérias do semestre para fazer upload de materiais em PDF, treinar com simulados e usar o Tutor Socrático.
                </p>
              </div>
              <button
                onClick={handleAbrirNovaDisciplina}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Criar disciplina</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {disciplinasFiltradas.map((disc) => (
                <div
                  key={disc.id}
                  onClick={() => onSelectDisciplina(disc)}
                  className="group p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between relative overflow-hidden"
                >
                  <div
                    className="absolute top-0 left-0 right-0 h-1.5"
                    style={{ backgroundColor: disc.cor || '#9333ea' }}
                  />

                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2 pt-1">
                      <div>
                        <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors line-clamp-1">
                          {disc.nome}
                        </h3>
                        {disc.professor && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Prof. {disc.professor}
                          </p>
                        )}
                      </div>
                      <div
                        className="w-3 h-3 rounded-full shrink-0 mt-1.5"
                        style={{ backgroundColor: disc.cor || '#9333ea' }}
                      />
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400 pt-1">
                      <span className="flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                        <span>Materiais & Resumos</span>
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                    <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      <span>Acessar Disciplina</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>

                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await moverParaLixeira('disciplina', disc.id, disc.nome, 'Painel de Disciplinas');
                        setDisciplinas((prev) => prev.filter((d) => d.id !== disc.id));
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      title="Mover disciplina para a lixeira"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Lado Direito: Seção "Próximas provas" & Gráfico Recharts */}
        <div className="lg:col-span-4 space-y-6">
          {/* Seção "Próximas provas" ordenada pela data mais próxima com quantos dias faltam */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-sky-500" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Próximas provas
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {provasFiltradas.length > 0 && (
                  <button
                    onClick={() => setShowCalendarExportModal(true)}
                    className="text-xs text-sky-600 dark:text-sky-400 font-semibold hover:underline cursor-pointer flex items-center gap-1"
                    title="Exportar para o Google Calendar"
                  >
                    <span>Exportar</span>
                  </button>
                )}
                {provasFiltradas.length > 0 && (
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                )}
                <button
                  onClick={onNavigateToCalendar}
                  className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-medium cursor-pointer"
                >
                  Ver todas
                </button>
              </div>
            </div>

            {/* Texto EXATO exigido pelo prompt se não houver provas */}
            {provasFiltradas.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center leading-relaxed">
                Nenhuma prova cadastrada. Adicione as datas na aba Provas de cada disciplina.
              </p>
            ) : (
              <div className="space-y-2.5">
                {provasFiltradas.slice(0, 4).map((prova) => {
                  const dias = calcularDiasRestantes(prova.data);
                  const urgente = dias <= 3 && dias >= 0;
                  const passou = dias < 0;

                  return (
                    <div
                      key={prova.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {prova.titulo}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full inline-block shrink-0"
                            style={{ backgroundColor: prova.disciplinaCor || '#9333ea' }}
                          />
                          <span className="truncate">{prova.disciplinaNome}</span>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {passou ? (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400">
                            Realizada
                          </span>
                        ) : urgente ? (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-bold flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {dias === 0 ? 'Hoje!' : dias === 1 ? 'Amanhã!' : `Faltam ${dias} dias`}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-semibold">
                            Faltam {dias} dias
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Gráfico de Rosca (Domínio de Tópicos - Recharts) */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-emerald-500" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Distribuição de Tópicos
                </h3>
              </div>
              <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                Perfil Firestore
              </span>
            </div>

            <div className="relative w-full h-44 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dadosGraficoRosca}
                    cx="50%"
                    cy="50%"
                    innerRadius={46}
                    outerRadius={68}
                    paddingAngle={totalTopicosRegistrados > 0 ? 4 : 0}
                    dataKey="value"
                    stroke="none"
                  >
                    {dadosGraficoRosca.map((entry, index) => (
                      <Cell key={`donut-cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  {totalTopicosRegistrados > 0 && (
                    <RechartsTooltip
                      formatter={(value: any, name: any) => [`${value} tópicos`, name]}
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.75rem',
                        color: '#f8fafc',
                        fontSize: '0.75rem',
                      }}
                      itemStyle={{ color: '#f8fafc' }}
                    />
                  )}
                </PieChart>
              </ResponsiveContainer>

              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                {totalTopicosRegistrados > 0 ? (
                  <>
                    <span className="text-xl font-black text-slate-900 dark:text-white leading-none">
                      {taxaAproveitamento}%
                    </span>
                    <span className="text-[10px] text-slate-500 font-semibold mt-0.5">
                      Domínio
                    </span>
                  </>
                ) : (
                  <span className="text-[11px] text-slate-400 font-medium">Sem dados</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL: NOVA DISCIPLINA */}
      {/* ========================================================================= */}
      {modalAberta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                    Nova Disciplina
                  </h3>
                  <p className="text-xs text-slate-500">Cadastre a matéria do seu semestre</p>
                </div>
              </div>
              <button
                onClick={() => setModalAberta(false)}
                className="text-slate-400 hover:text-slate-600 text-lg p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCriarDisciplina} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nome da Disciplina *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Cálculo Diferencial, Direito Penal, Anatomia..."
                  value={novaNome}
                  onChange={(e) => setNovaNome(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Professor(a) (Opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Prof. Dr. Silva"
                  value={novoProfessor}
                  onChange={(e) => setNovoProfessor(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              {/* Período acadêmico: o período atual vem selecionado por padrão */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Período da Disciplina
                </label>
                <select
                  value={periodoNovaDisciplinaId}
                  onChange={(e) => setPeriodoNovaDisciplinaId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  {periodos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome} {p.atual ? '(Atual)' : ''}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  O período atual vem pré-selecionado automaticamente.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Cor de Identificação
                </label>
                <div className="flex items-center gap-2.5 flex-wrap">
                  {PALETA_CORES.map((cor) => (
                    <button
                      key={cor.hex}
                      type="button"
                      onClick={() => setCorSelecionada(cor.hex)}
                      className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${cor.bg} ${
                        corSelecionada === cor.hex
                          ? 'ring-4 ring-offset-2 ring-purple-500 scale-110'
                          : 'opacity-80 hover:opacity-100 hover:scale-105'
                      }`}
                      title={cor.nome}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalAberta(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoDisciplina || !novaNome.trim()}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {salvandoDisciplina ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <span>Salvar Disciplina</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: RENOMEAR PERÍODO ATUAL */}
      {/* ========================================================================= */}
      {showRenomearPeriodoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <Pencil className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                    Renomear Período
                  </h3>
                  <p className="text-xs text-slate-500">Altere a identificação do seu semestre</p>
                </div>
              </div>
              <button
                onClick={() => setShowRenomearPeriodoModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRenomearPeriodoSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nome do Período *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: 2026.2 ou 3º período"
                  value={periodoRenomeandoNome}
                  onChange={(e) => setPeriodoRenomeandoNome(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRenomearPeriodoModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoRenomeacao || !periodoRenomeandoNome.trim()}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {salvandoRenomeacao ? 'Salvando...' : 'Salvar Nome'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ENCERRAR PERÍODO E COMEÇAR O PRÓXIMO */}
      {/* ========================================================================= */}
      {showEncerrarPeriodoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <Archive className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                    Encerrar Período & Iniciar Próximo
                  </h3>
                  <p className="text-xs text-slate-500">
                    Arquiva o período atual ({periodoAtual?.nome}) e prepara o novo semestre.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowEncerrarPeriodoModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEncerrarPeriodoSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nome do Novo Período *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: 2026.2 ou 4º período"
                  value={novoPeriodoNome}
                  onChange={(e) => setNovoPeriodoNome(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Data de Início
                  </label>
                  <input
                    type="date"
                    value={novoPeriodoInicio}
                    onChange={(e) => setNovoPeriodoInicio(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Data de Término (Opcional)
                  </label>
                  <input
                    type="date"
                    value={novoPeriodoFim}
                    onChange={(e) => setNovoPeriodoFim(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Pergunta quais disciplinas continuam (ex: anuais) */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                  Quais disciplinas continuam no próximo período?
                </label>
                <p className="text-[11px] text-slate-500">
                  Selecione disciplinas anuais ou que continuarão ativas no novo semestre. Elas serão replicadas com seus conteúdos mantidos.
                </p>

                {disciplinasFiltradas.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">
                    Nenhuma disciplina no período atual para continuar.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {disciplinasFiltradas.map((disc) => {
                      const selecionada = disciplinasQueContinuam.includes(disc.id);
                      return (
                        <div
                          key={disc.id}
                          onClick={() => {
                            if (selecionada) {
                              setDisciplinasQueContinuam((prev) =>
                                prev.filter((id) => id !== disc.id)
                              );
                            } else {
                              setDisciplinasQueContinuam((prev) => [...prev, disc.id]);
                            }
                          }}
                          className={`p-3 rounded-xl border text-xs flex items-center justify-between cursor-pointer transition-all ${
                            selecionada
                              ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-300 dark:border-purple-800'
                              : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: disc.cor || '#9333ea' }}
                            />
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {disc.nome}
                            </span>
                          </div>

                          <div className="text-purple-600 dark:text-purple-400">
                            {selecionada ? (
                              <CheckSquare className="w-4 h-4" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowEncerrarPeriodoModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={processandoEncerramento || !novoPeriodoNome.trim()}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {processandoEncerramento ? 'Encerrando e iniciando...' : 'Encerrar e Iniciar Novo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Exportar para o Google Calendar */}
      {showCalendarExportModal && (
        <ExportGoogleCalendarModal
          provas={provasFiltradas}
          onClose={() => setShowCalendarExportModal(false)}
        />
      )}
    </div>
  );
};
