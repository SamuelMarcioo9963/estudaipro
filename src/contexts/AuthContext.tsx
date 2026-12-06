import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  deleteUser,
  GoogleAuthProvider,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  setCachedAccessToken,
  getCachedAccessToken,
} from '../firebase';
import { UserProfile, PerfilStats } from '../types';
import {
  calcularNivelInfo,
  calcularNovoStreak,
  avaliarNovasConquistas,
} from '../utils/gamification';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  stats: PerfilStats | null;
  loading: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<Omit<UserProfile, 'uid'>>) => Promise<void>;
  incrementarUsoTutor: () => Promise<boolean>; // Returns false if reached 100 limit
  registrarTopicoErro: (topico: string) => Promise<void>;
  registrarTopicoDominado: (topico: string) => Promise<void>;
  registrarRevisaoCard: (qualidade: number, topico: string) => Promise<{
    xpGanha: number;
    novoNivel: number;
    subiuNivel: boolean;
    novasConquistas: string[];
    streakAtual: number;
    primeiroEstudoHoje: boolean;
  }>;
  adicionarXpEstudo: (pontos: number, motivo: string, incrementarTarefas?: boolean) => Promise<{
    xpGanha: number;
    novoNivel: number;
    subiuNivel: boolean;
  }>;
  adicionarTempoEstudo: (segundos: number, contexto?: string) => Promise<{
    xpGanha: number;
    novoNivel: number;
    subiuNivel: boolean;
    novasConquistas: string[];
    minutosTotais: number;
  }>;
  excluirContaLGPD: () => Promise<void>;
  reloadStats: () => Promise<void>;
  getCalendarAccessToken: () => Promise<string | null>;
  toggleFavoritoIA: (nome: string) => Promise<void>;
  toggleFavoritoCurso: (nome: string) => Promise<void>;
  toggleCompetenciaTrilha: (trilhaId: string, competencia: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const MAX_MENSAGENS_MES = 100;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<PerfilStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Month reference string "YYYY-MM"
  const getCurrentMonthRef = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };

  const loadUserData = async (currentUser: User) => {
    const uid = currentUser.uid;
    const userDocRef = doc(db, 'users', uid);
    const statsDocRef = doc(db, 'users', uid, 'perfil', 'stats');

    try {
      // 1. Load or create user profile
      const userSnap = await getDoc(userDocRef);
      if (!userSnap.exists()) {
        const initialProfile: UserProfile = {
          uid,
          nome: currentUser.displayName || 'Estudante',
          email: currentUser.email || '',
          instituicao: '',
          curso: '',
          areaCurso: '',
          semestre: '1',
          metaHorasComplementares: 100,
          horasIniciais: 0,
          plano: 'Grátis',
          criadoEm: new Date().toISOString(),
          metaHorasSemanais: 5,
          favoritosIA: [],
          createdAt: new Date().toISOString(),
        };
        await setDoc(userDocRef, initialProfile);
        setProfile(initialProfile);
      } else {
        const data = userSnap.data();
        setProfile({
          uid,
          nome: data.nome || currentUser.displayName || 'Estudante',
          email: data.email || currentUser.email || '',
          instituicao: data.instituicao || '',
          curso: data.curso || '',
          areaCurso: data.areaCurso || '',
          semestre: data.semestre || '1',
          metaHorasComplementares: data.metaHorasComplementares ?? 100,
          horasIniciais: data.horasIniciais ?? 0,
          plano: data.plano || 'Grátis',
          dataAceiteTermos: data.dataAceiteTermos,
          criadoEm: data.criadoEm || data.createdAt || new Date().toISOString(),
          metaHorasSemanais: data.metaHorasSemanais ?? 5,
          favoritosIA: data.favoritosIA || [],
          favoritosCursos: data.favoritosCursos || [],
          trilhas: data.trilhas || {},
          createdAt: data.createdAt || data.criadoEm || new Date().toISOString(),
        });
      }

      // 2. Load or reset monthly stats
      const currentMonth = getCurrentMonthRef();
      const statsSnap = await getDoc(statsDocRef);

      if (!statsSnap.exists()) {
        const initialStats: PerfilStats = {
          topicosDominados: [],
          topicosComErro: [],
          contagemUsoMensal: 0,
          mesReferencia: currentMonth,
          updatedAt: new Date().toISOString(),
          xp: 0,
          nivel: 1,
          totalCardsRevisados: 0,
          tempoEstudoSegundos: 0,
          tempoEstudoMinutos: 0,
          streakDias: 1,
          ultimoDiaEstudo: new Date().toISOString().split('T')[0],
          conquistas: [],
          totalTarefasConcluidas: 0,
        };
        await setDoc(statsDocRef, initialStats);
        setStats(initialStats);
      } else {
        const existingData = statsSnap.data() as PerfilStats;
        const normalizedStats: PerfilStats = {
          ...existingData,
          xp: existingData.xp ?? 0,
          nivel: existingData.nivel ?? calcularNivelInfo(existingData.xp ?? 0).nivel,
          totalCardsRevisados: existingData.totalCardsRevisados ?? 0,
          tempoEstudoSegundos: existingData.tempoEstudoSegundos ?? 0,
          tempoEstudoMinutos: existingData.tempoEstudoMinutos ?? Math.floor((existingData.tempoEstudoSegundos ?? 0) / 60),
          streakDias: existingData.streakDias ?? 1,
          ultimoDiaEstudo: existingData.ultimoDiaEstudo ?? new Date().toISOString().split('T')[0],
          conquistas: existingData.conquistas ?? [],
          totalTarefasConcluidas: existingData.totalTarefasConcluidas ?? 0,
        };

        // Check if month changed to reset usage count
        if (existingData.mesReferencia !== currentMonth) {
          const resetStats: PerfilStats = {
            ...normalizedStats,
            contagemUsoMensal: 0,
            mesReferencia: currentMonth,
            updatedAt: new Date().toISOString(),
          };
          await setDoc(statsDocRef, resetStats);
          setStats(resetStats);
        } else {
          setStats(normalizedStats);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await loadUserData(currentUser);
      } else {
        setProfile(null);
        setStats(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setCachedAccessToken(credential.accessToken);
      }
    } catch (error) {
      console.error('Falha ao autenticar com Google:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setCachedAccessToken(null);
    } catch (error) {
      console.error('Falha ao deslogar:', error);
      throw error;
    }
  };

  const getCalendarAccessToken = async (): Promise<string | null> => {
    const cached = getCachedAccessToken();
    if (cached) return cached;

    // Se o token ainda não estiver em memória (ex: sessão reaberta), solicita via popup com consentimento
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setCachedAccessToken(credential.accessToken);
        return credential.accessToken;
      }
      return null;
    } catch (error) {
      console.error('Erro ao conectar ao Google Agenda:', error);
      throw error;
    }
  };

  const updateProfile = async (data: Partial<Omit<UserProfile, 'uid'>>) => {
    if (!user) return;
    const userDocRef = doc(db, 'users', user.uid);
    try {
      await setDoc(userDocRef, data, { merge: true });
      setProfile((prev) => (prev ? { ...prev, ...data } : null));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const incrementarUsoTutor = async (): Promise<boolean> => {
    if (!user) return false;
    const currentStats = stats;
    const currentCount = currentStats?.contagemUsoMensal || 0;

    if (currentCount >= MAX_MENSAGENS_MES) {
      return false; // Limit reached
    }

    const nextCount = currentCount + 1;
    const statsDocRef = doc(db, 'users', user.uid, 'perfil', 'stats');
    const currentMonth = getCurrentMonthRef();

    try {
      await updateDoc(statsDocRef, {
        contagemUsoMensal: nextCount,
        mesReferencia: currentMonth,
        updatedAt: new Date().toISOString(),
      });
      setStats((prev) => (prev ? { ...prev, contagemUsoMensal: nextCount } : null));
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/perfil/stats`);
      return false;
    }
  };

  const registrarTopicoErro = async (topico: string) => {
    if (!user || !topico) return;
    const statsDocRef = doc(db, 'users', user.uid, 'perfil', 'stats');
    try {
      const currentList = stats?.topicosComErro || [];
      if (!currentList.includes(topico)) {
        const updated = [...currentList, topico].slice(-50); // Bounded array
        await updateDoc(statsDocRef, {
          topicosComErro: updated,
          updatedAt: new Date().toISOString(),
        });
        setStats((prev) => (prev ? { ...prev, topicosComErro: updated } : null));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/perfil/stats`);
    }
  };

  const registrarTopicoDominado = async (topico: string) => {
    if (!user || !topico) return;
    const statsDocRef = doc(db, 'users', user.uid, 'perfil', 'stats');
    try {
      const currentDominados = stats?.topicosDominados || [];
      const currentErros = stats?.topicosComErro || [];

      const newDominados = currentDominados.includes(topico) ? currentDominados : [...currentDominados, topico].slice(-50);
      const newErros = currentErros.filter((t) => t !== topico);

      await updateDoc(statsDocRef, {
        topicosDominados: newDominados,
        topicosComErro: newErros,
        updatedAt: new Date().toISOString(),
      });
      setStats((prev) => (prev ? { ...prev, topicosDominados: newDominados, topicosComErro: newErros } : null));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/perfil/stats`);
    }
  };

  const registrarRevisaoCard = async (
    qualidade: number,
    topico: string
  ): Promise<{
    xpGanha: number;
    novoNivel: number;
    subiuNivel: boolean;
    novasConquistas: string[];
    streakAtual: number;
    primeiroEstudoHoje: boolean;
  }> => {
    if (!user) {
      return {
        xpGanha: 0,
        novoNivel: 1,
        subiuNivel: false,
        novasConquistas: [],
        streakAtual: 1,
        primeiroEstudoHoje: false,
      };
    }

    const statsDocRef = doc(db, 'users', user.uid, 'perfil', 'stats');
    const hoje = new Date().toISOString().split('T')[0];

    const currentStats: PerfilStats = stats || {
      topicosDominados: [],
      topicosComErro: [],
      contagemUsoMensal: 0,
      mesReferencia: getCurrentMonthRef(),
      updatedAt: new Date().toISOString(),
      xp: 0,
      nivel: 1,
      totalCardsRevisados: 0,
      streakDias: 1,
      ultimoDiaEstudo: hoje,
      conquistas: [],
      totalTarefasConcluidas: 0,
    };

    // 1. XP de Flashcard:
    // Base: +15 XP. Acerto (qualidade >= 3): +10 XP bônus
    let xpGanho = 15;
    if (qualidade >= 3) {
      xpGanho += 10;
    }

    // 2. Frequência / Streak de estudos:
    const { novoStreak, primeiroEstudoHoje } = calcularNovoStreak(
      currentStats.ultimoDiaEstudo,
      currentStats.streakDias
    );

    // Bônus diário de presença/frequência no primeiro estudo do dia: +30 XP
    if (primeiroEstudoHoje) {
      xpGanho += 30;
    }

    // 3. Atualizar contadores
    const novoTotalCards = (currentStats.totalCardsRevisados || 0) + 1;
    const currentDominados = currentStats.topicosDominados || [];
    const currentErros = currentStats.topicosComErro || [];

    let novosDominados = currentDominados;
    let novosErros = currentErros;

    if (topico) {
      if (qualidade < 3) {
        if (!currentErros.includes(topico)) {
          novosErros = [...currentErros, topico].slice(-50);
        }
      } else {
        novosDominados = currentDominados.includes(topico)
          ? currentDominados
          : [...currentDominados, topico].slice(-50);
        novosErros = currentErros.filter((t) => t !== topico);
      }
    }

    let xpAcumulado = (currentStats.xp || 0) + xpGanho;

    // 4. Avaliar Conquistas (Badges)
    const statsTemp: PerfilStats = {
      ...currentStats,
      xp: xpAcumulado,
      totalCardsRevisados: novoTotalCards,
      streakDias: novoStreak,
      ultimoDiaEstudo: hoje,
      topicosDominados: novosDominados,
      topicosComErro: novosErros,
    };

    const { novasConquistas, xpBonusTotal } = avaliarNovasConquistas(statsTemp);
    if (xpBonusTotal > 0) {
      xpAcumulado += xpBonusTotal;
      xpGanho += xpBonusTotal;
    }

    const conquistasAtualizadas = Array.from(
      new Set([...(currentStats.conquistas || []), ...novasConquistas.map((c) => c.id)])
    );

    // 5. Verificar evolução de nível
    const nivelAnterior = currentStats.nivel || calcularNivelInfo(currentStats.xp || 0).nivel;
    const nivelInfoNovo = calcularNivelInfo(xpAcumulado);
    const novoNivel = nivelInfoNovo.nivel;
    const subiuNivel = novoNivel > nivelAnterior;

    const updatedStats: PerfilStats = {
      ...currentStats,
      xp: xpAcumulado,
      nivel: novoNivel,
      totalCardsRevisados: novoTotalCards,
      streakDias: novoStreak,
      ultimoDiaEstudo: hoje,
      topicosDominados: novosDominados,
      topicosComErro: novosErros,
      conquistas: conquistasAtualizadas,
      updatedAt: new Date().toISOString(),
    };

    try {
      await updateDoc(statsDocRef, {
        xp: xpAcumulado,
        nivel: novoNivel,
        totalCardsRevisados: novoTotalCards,
        streakDias: novoStreak,
        ultimoDiaEstudo: hoje,
        topicosDominados: novosDominados,
        topicosComErro: novosErros,
        conquistas: conquistasAtualizadas,
        updatedAt: new Date().toISOString(),
      });
      setStats(updatedStats);
    } catch (error) {
      console.warn('Erro ao atualizar gamificação no Firestore:', error);
      setStats(updatedStats);
    }

    return {
      xpGanha: xpGanho,
      novoNivel,
      subiuNivel,
      novasConquistas: novasConquistas.map((c) => c.titulo),
      streakAtual: novoStreak,
      primeiroEstudoHoje,
    };
  };

  const adicionarXpEstudo = async (
    pontos: number,
    motivo: string,
    incrementarTarefas: boolean = false
  ): Promise<{
    xpGanha: number;
    novoNivel: number;
    subiuNivel: boolean;
  }> => {
    if (!user || pontos <= 0) {
      return { xpGanha: 0, novoNivel: 1, subiuNivel: false };
    }

    const statsDocRef = doc(db, 'users', user.uid, 'perfil', 'stats');
    const hoje = new Date().toISOString().split('T')[0];

    const currentStats: PerfilStats = stats || {
      topicosDominados: [],
      topicosComErro: [],
      contagemUsoMensal: 0,
      mesReferencia: getCurrentMonthRef(),
      updatedAt: new Date().toISOString(),
      xp: 0,
      nivel: 1,
      totalCardsRevisados: 0,
      streakDias: 1,
      ultimoDiaEstudo: hoje,
      conquistas: [],
      totalTarefasConcluidas: 0,
    };

    const { novoStreak } = calcularNovoStreak(
      currentStats.ultimoDiaEstudo,
      currentStats.streakDias
    );

    const novoTotalTarefas = (currentStats.totalTarefasConcluidas || 0) + (incrementarTarefas ? 1 : 0);
    let xpAcumulado = (currentStats.xp || 0) + pontos;

    const statsTemp: PerfilStats = {
      ...currentStats,
      xp: xpAcumulado,
      streakDias: novoStreak,
      ultimoDiaEstudo: hoje,
      totalTarefasConcluidas: novoTotalTarefas,
    };

    const { novasConquistas, xpBonusTotal } = avaliarNovasConquistas(statsTemp);
    if (xpBonusTotal > 0) {
      xpAcumulado += xpBonusTotal;
    }

    const conquistasAtualizadas = Array.from(
      new Set([...(currentStats.conquistas || []), ...novasConquistas.map((c) => c.id)])
    );

    const nivelAnterior = currentStats.nivel || calcularNivelInfo(currentStats.xp || 0).nivel;
    const novoNivelInfo = calcularNivelInfo(xpAcumulado);
    const novoNivel = novoNivelInfo.nivel;
    const subiuNivel = novoNivel > nivelAnterior;

    const updatedStats: PerfilStats = {
      ...currentStats,
      xp: xpAcumulado,
      nivel: novoNivel,
      streakDias: novoStreak,
      ultimoDiaEstudo: hoje,
      totalTarefasConcluidas: novoTotalTarefas,
      conquistas: conquistasAtualizadas,
      updatedAt: new Date().toISOString(),
    };

    try {
      await updateDoc(statsDocRef, {
        xp: xpAcumulado,
        nivel: novoNivel,
        streakDias: novoStreak,
        ultimoDiaEstudo: hoje,
        totalTarefasConcluidas: novoTotalTarefas,
        conquistas: conquistasAtualizadas,
        updatedAt: new Date().toISOString(),
      });
      setStats(updatedStats);
    } catch (error) {
      console.warn('Erro ao atualizar XP no Firestore:', error);
      setStats(updatedStats);
    }

    return {
      xpGanha: pontos + xpBonusTotal,
      novoNivel,
      subiuNivel,
    };
  };

  const adicionarTempoEstudo = async (
    segundos: number,
    contexto: string = 'Estudo ativo'
  ): Promise<{
    xpGanha: number;
    novoNivel: number;
    subiuNivel: boolean;
    novasConquistas: string[];
    minutosTotais: number;
  }> => {
    if (!user || segundos <= 0) {
      return {
        xpGanha: 0,
        novoNivel: stats?.nivel || 1,
        subiuNivel: false,
        novasConquistas: [],
        minutosTotais: stats?.tempoEstudoMinutos || 0,
      };
    }

    const statsDocRef = doc(db, 'users', user.uid, 'perfil', 'stats');
    const hoje = new Date().toISOString().split('T')[0];

    const currentStats: PerfilStats = stats || {
      topicosDominados: [],
      topicosComErro: [],
      contagemUsoMensal: 0,
      mesReferencia: getCurrentMonthRef(),
      updatedAt: new Date().toISOString(),
      xp: 0,
      nivel: 1,
      totalCardsRevisados: 0,
      tempoEstudoSegundos: 0,
      tempoEstudoMinutos: 0,
      streakDias: 1,
      ultimoDiaEstudo: hoje,
      conquistas: [],
      totalTarefasConcluidas: 0,
    };

    const { novoStreak } = calcularNovoStreak(
      currentStats.ultimoDiaEstudo,
      currentStats.streakDias
    );

    const novoSegundos = (currentStats.tempoEstudoSegundos || 0) + Math.round(segundos);
    const novoMinutos = Math.floor(novoSegundos / 60);

    // XP por tempo de estudo: 1 XP para cada minuto estudado
    const minutosGanhosNestaSessao = Math.max(1, Math.round(segundos / 60));
    const xpPorTempo = minutosGanhosNestaSessao;

    let xpAcumulado = (currentStats.xp || 0) + xpPorTempo;

    const statsTemp: PerfilStats = {
      ...currentStats,
      xp: xpAcumulado,
      tempoEstudoSegundos: novoSegundos,
      tempoEstudoMinutos: novoMinutos,
      streakDias: novoStreak,
      ultimoDiaEstudo: hoje,
    };

    const { novasConquistas, xpBonusTotal } = avaliarNovasConquistas(statsTemp);
    if (xpBonusTotal > 0) {
      xpAcumulado += xpBonusTotal;
    }

    const conquistasAtualizadas = Array.from(
      new Set([...(currentStats.conquistas || []), ...novasConquistas.map((c) => c.id)])
    );

    const nivelAnterior = currentStats.nivel || calcularNivelInfo(currentStats.xp || 0).nivel;
    const novoNivelInfo = calcularNivelInfo(xpAcumulado);
    const novoNivel = novoNivelInfo.nivel;
    const subiuNivel = novoNivel > nivelAnterior;

    const updatedStats: PerfilStats = {
      ...currentStats,
      xp: xpAcumulado,
      nivel: novoNivel,
      tempoEstudoSegundos: novoSegundos,
      tempoEstudoMinutos: novoMinutos,
      streakDias: novoStreak,
      ultimoDiaEstudo: hoje,
      conquistas: conquistasAtualizadas,
      updatedAt: new Date().toISOString(),
    };

    try {
      await updateDoc(statsDocRef, {
        xp: xpAcumulado,
        nivel: novoNivel,
        tempoEstudoSegundos: novoSegundos,
        tempoEstudoMinutos: novoMinutos,
        streakDias: novoStreak,
        ultimoDiaEstudo: hoje,
        conquistas: conquistasAtualizadas,
        updatedAt: new Date().toISOString(),
      });
      setStats(updatedStats);
    } catch (error) {
      console.warn('Erro ao atualizar tempo de estudo no Firestore:', error);
      setStats(updatedStats);
    }

    return {
      xpGanha: xpPorTempo + xpBonusTotal,
      novoNivel,
      subiuNivel,
      novasConquistas: novasConquistas.map((c) => c.titulo),
      minutosTotais: novoMinutos,
    };
  };

  const reloadStats = async () => {
    if (!user) return;
    const statsDocRef = doc(db, 'users', user.uid, 'perfil', 'stats');
    try {
      const snap = await getDoc(statsDocRef);
      if (snap.exists()) {
        setStats(snap.data() as PerfilStats);
      }
    } catch (error) {
      console.warn('Erro ao recarregar estatísticas:', error);
    }
  };

  // Complete LGPD account & data deletion
  const excluirContaLGPD = async () => {
    if (!user) return;
    const uid = user.uid;

    try {
      // 1. Delete all subcollections recursively
      const disciplinasRef = collection(db, 'users', uid, 'disciplinas');
      const disciplinasSnap = await getDocs(disciplinasRef);

      for (const discDoc of disciplinasSnap.docs) {
        const discId = discDoc.id;

        // Materiais
        const matSnap = await getDocs(collection(db, 'users', uid, 'disciplinas', discId, 'materiais'));
        for (const m of matSnap.docs) {
          await deleteDoc(m.ref);
        }

        // Provas
        const provasSnap = await getDocs(collection(db, 'users', uid, 'disciplinas', discId, 'provas'));
        for (const p of provasSnap.docs) {
          await deleteDoc(p.ref);
        }

        // Cards
        const cardsSnap = await getDocs(collection(db, 'users', uid, 'disciplinas', discId, 'cards'));
        for (const c of cardsSnap.docs) {
          await deleteDoc(c.ref);
        }

        await deleteDoc(discDoc.ref);
      }

      // Stats
      await deleteDoc(doc(db, 'users', uid, 'perfil', 'stats'));
      // User root doc
      await deleteDoc(doc(db, 'users', uid));

      // Finally delete Firebase Auth user
      await deleteUser(user);
    } catch (error) {
      console.error('Erro na exclusão LGPD:', error);
      throw error;
    }
  };

  const toggleFavoritoIA = async (nome: string) => {
    if (!user) return;
    const currentFavs = profile?.favoritosIA || [];
    const isFav = currentFavs.includes(nome);
    const updatedFavs = isFav
      ? currentFavs.filter((f) => f !== nome)
      : [...currentFavs, nome];

    const userDocRef = doc(db, 'users', user.uid);
    try {
      await updateDoc(userDocRef, {
        favoritosIA: updatedFavs,
      });
      setProfile((prev) => (prev ? { ...prev, favoritosIA: updatedFavs } : null));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const toggleFavoritoCurso = async (nome: string) => {
    if (!user) return;
    const currentFavs = profile?.favoritosCursos || [];
    const isFav = currentFavs.includes(nome);
    const updatedFavs = isFav
      ? currentFavs.filter((f) => f !== nome)
      : [...currentFavs, nome];

    const userDocRef = doc(db, 'users', user.uid);
    try {
      await updateDoc(userDocRef, {
        favoritosCursos: updatedFavs,
      });
      setProfile((prev) => (prev ? { ...prev, favoritosCursos: updatedFavs } : null));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const toggleCompetenciaTrilha = async (trilhaId: string, competencia: string) => {
    if (!user) return;
    const currentTrilhas = profile?.trilhas || {};
    const compsDaTrilha = currentTrilhas[trilhaId] || [];
    const hasComp = compsDaTrilha.includes(competencia);
    const updatedComps = hasComp
      ? compsDaTrilha.filter((c) => c !== competencia)
      : [...compsDaTrilha, competencia];

    const updatedTrilhas = {
      ...currentTrilhas,
      [trilhaId]: updatedComps,
    };

    const userDocRef = doc(db, 'users', user.uid);
    try {
      await updateDoc(userDocRef, {
        trilhas: updatedTrilhas,
      });
      setProfile((prev) => (prev ? { ...prev, trilhas: updatedTrilhas } : null));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        stats,
        loading,
        loginWithGoogle,
        logout,
        updateProfile,
        incrementarUsoTutor,
        registrarTopicoErro,
        registrarTopicoDominado,
        registrarRevisaoCard,
        adicionarXpEstudo,
        adicionarTempoEstudo,
        excluirContaLGPD,
        reloadStats,
        getCalendarAccessToken,
        toggleFavoritoIA,
        toggleFavoritoCurso,
        toggleCompetenciaTrilha,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider');
  }
  return context;
};
