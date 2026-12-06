import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  collection,
  getDocs,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  orderBy,
  query,
  limit,
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthContext';
import {
  initializeFCM,
  requestFCMTokenAndPermission,
  salvarNotificacaoFirestore,
  dispararNotificacaoNativa,
  avaliarAlertasPendentes,
} from '../services/fcmService';
import { NotificacaoItem, NotificationPreferences, Prova, Flashcard } from '../types';

interface NotificationContextType {
  permission: NotificationPermission | 'unsupported';
  fcmToken: string | null;
  preferences: NotificationPreferences;
  notificacoes: NotificacaoItem[];
  unreadCount: number;
  foregroundAlert: NotificacaoItem | null;
  requestPushPermission: () => Promise<boolean>;
  updatePreferences: (newPrefs: Partial<NotificationPreferences>) => Promise<void>;
  marcarComoLida: (id: string) => Promise<void>;
  marcarTodasComoLidas: () => Promise<void>;
  limparNotificacoes: () => Promise<void>;
  testarNotificacao: (tipo: 'prova' | 'revisao') => Promise<void>;
  verificarAlertasEstudo: (provas: Prova[], cardsParaRevisar: Flashcard[]) => Promise<void>;
  fecharForegroundAlert: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

const PREFERENCIAS_PADRAO: NotificationPreferences = {
  notificarProvas: true,
  notificarRevisoes: true,
  diasAntesProva: [7, 3, 1],
  somHabilitado: true,
  fcmToken: null,
  permissaoStatus: 'default',
};

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<NotificationPreferences>(PREFERENCIAS_PADRAO);
  const [notificacoes, setNotificacoes] = useState<NotificacaoItem[]>([]);
  const [foregroundAlert, setForegroundAlert] = useState<NotificacaoItem | null>(null);

  // Verificar status inicial da permissão
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermission(Notification.permission);
    } else {
      setPermission('unsupported');
    }
  }, []);

  // Fechar alerta após 7 segundos automaticamente se não interagido
  useEffect(() => {
    if (!foregroundAlert) return;
    const timer = setTimeout(() => {
      setForegroundAlert(null);
    }, 7000);
    return () => clearTimeout(timer);
  }, [foregroundAlert]);

  // Carregar preferências e histórico de notificações do Firestore
  const carregarDadosNotificacoes = useCallback(async (uid: string) => {
    try {
      // 1. Preferências
      const prefSnap = await getDoc(doc(db, 'users', uid, 'perfil', 'notifications'));
      if (prefSnap.exists()) {
        const data = prefSnap.data() as Partial<NotificationPreferences>;
        setPreferences((prev) => ({
          ...prev,
          ...data,
          fcmToken: data.fcmToken || prev.fcmToken,
        }));
        if (data.fcmToken) {
          setFcmToken(data.fcmToken);
        }
      }

      // 2. Histórico de Notificações
      const notifQuery = query(
        collection(db, 'users', uid, 'notificacoes'),
        limit(50)
      );
      const snap = await getDocs(notifQuery);
      const items: NotificacaoItem[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<NotificacaoItem, 'id'>),
      }));

      // Ordenar pelas mais recentes
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setNotificacoes(items);
    } catch (e) {
      console.error('Erro ao carregar notificações do usuário:', e);
    }
  }, []);

  // Inicializar FCM e escutar mensagens em primeiro plano quando usuário logar
  useEffect(() => {
    if (!user) {
      setNotificacoes([]);
      setFcmToken(null);
      return;
    }

    carregarDadosNotificacoes(user.uid);

    // Inicializar listener FCM
    initializeFCM((payload) => {
      const title = payload.notification?.title || payload.data?.title || 'Estuda.ai';
      const body = payload.notification?.body || payload.data?.body || 'Novo alerta de estudos';
      const tipo = (payload.data?.tipo as any) || 'sistema';

      const novoItem: NotificacaoItem = {
        id: `fcm_${Date.now()}`,
        tipo,
        titulo: title,
        mensagem: body,
        lida: false,
        metadata: payload.data,
        createdAt: new Date().toISOString(),
      };

      setForegroundAlert(novoItem);
      setNotificacoes((prev) => [novoItem, ...prev]);

      if (user) {
        salvarNotificacaoFirestore(user.uid, {
          tipo: novoItem.tipo,
          titulo: novoItem.titulo,
          mensagem: novoItem.mensagem,
          lida: false,
          metadata: novoItem.metadata,
          createdAt: novoItem.createdAt,
        });
      }

      dispararNotificacaoNativa(title, body, tipo, payload.data, preferences.somHabilitado);
    });
  }, [user, carregarDadosNotificacoes, preferences.somHabilitado]);

  // Solicitar permissão do navegador e obter token FCM
  const requestPushPermission = async (): Promise<boolean> => {
    if (!user) return false;
    try {
      const res = await requestFCMTokenAndPermission(user.uid);
      setPermission(res.permission);
      if (res.token) {
        setFcmToken(res.token);
        setPreferences((prev) => ({
          ...prev,
          fcmToken: res.token,
          permissaoStatus: res.permission,
        }));
        return true;
      }
      return res.permission === 'granted';
    } catch (e) {
      console.error('Erro ao solicitar permissão de notificações push:', e);
      return false;
    }
  };

  // Atualizar preferências de notificação
  const updatePreferences = async (newPrefs: Partial<NotificationPreferences>) => {
    if (!user) return;
    try {
      const merged = { ...preferences, ...newPrefs, updatedAt: new Date().toISOString() };
      setPreferences(merged);
      await setDoc(doc(db, 'users', user.uid, 'perfil', 'notifications'), merged, { merge: true });
    } catch (e) {
      console.error('Erro ao atualizar preferências:', e);
    }
  };

  // Marcar como lida
  const marcarComoLida = async (id: string) => {
    if (!user) return;
    try {
      setNotificacoes((prev) =>
        prev.map((item) => (item.id === id ? { ...item, lida: true } : item))
      );
      if (!id.startsWith('temp_') && !id.startsWith('fcm_')) {
        await updateDoc(doc(db, 'users', user.uid, 'notificacoes', id), { lida: true });
      }
    } catch (e) {
      console.error('Erro ao marcar notificação como lida:', e);
    }
  };

  // Marcar todas como lidas
  const marcarTodasComoLidas = async () => {
    if (!user) return;
    try {
      setNotificacoes((prev) => prev.map((item) => ({ ...item, lida: true })));
      const promises = notificacoes
        .filter((n) => !n.lida && !n.id.startsWith('temp_') && !n.id.startsWith('fcm_'))
        .map((n) => updateDoc(doc(db, 'users', user.uid, 'notificacoes', n.id), { lida: true }));
      await Promise.all(promises);
    } catch (e) {
      console.error('Erro ao marcar todas como lidas:', e);
    }
  };

  // Limpar todas
  const limparNotificacoes = async () => {
    if (!user) return;
    try {
      const toDelete = [...notificacoes];
      setNotificacoes([]);
      const promises = toDelete
        .filter((n) => !n.id.startsWith('temp_') && !n.id.startsWith('fcm_'))
        .map((n) => deleteDoc(doc(db, 'users', user.uid, 'notificacoes', n.id)));
      await Promise.all(promises);
    } catch (e) {
      console.error('Erro ao limpar notificações:', e);
    }
  };

  // Disparar notificação de teste (Prova ou Revisão)
  const testarNotificacao = async (tipo: 'prova' | 'revisao') => {
    let titulo = '';
    let mensagem = '';
    let metadata: any = {};

    if (tipo === 'prova') {
      titulo = '🚨 Teste FCM: Prova de Cálculo em 2 dias!';
      mensagem = 'Lembrete automático do Estuda.ai via Firebase Cloud Messaging. Revise seus resumos!';
      metadata = { tipo: 'prova', diasRestantes: 2, disciplinaNome: 'Cálculo Diferencial' };
    } else {
      titulo = '🧠 Teste FCM: Hora de Revisar Flashcards!';
      mensagem = 'Você tem flashcards acumulados no ciclo de repetição espaçada (SM-2). Pratique agora!';
      metadata = { tipo: 'revisao', cardsCount: 7 };
    }

    const item: NotificacaoItem = {
      id: `temp_${Date.now()}`,
      tipo,
      titulo,
      mensagem,
      lida: false,
      metadata,
      createdAt: new Date().toISOString(),
    };

    setForegroundAlert(item);
    setNotificacoes((prev) => [item, ...prev]);

    // Disparar nativo do sistema operacional e som
    await dispararNotificacaoNativa(titulo, mensagem, tipo, metadata, preferences.somHabilitado);

    // Salvar no Firestore se logado
    if (user) {
      const savedId = await salvarNotificacaoFirestore(user.uid, {
        tipo,
        titulo,
        mensagem,
        lida: false,
        metadata,
        createdAt: item.createdAt,
      });
      if (savedId) {
        setNotificacoes((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, id: savedId } : n))
        );
      }
    }
  };

  // Verificar automaticamente provas e revisões e notificar aluno se necessário
  const verificarAlertasEstudo = async (provas: Prova[], cardsParaRevisar: Flashcard[]) => {
    if (!user) return;

    const { alertasProvas, alertaRevisao } = avaliarAlertasPendentes(
      provas,
      cardsParaRevisar,
      preferences
    );

    const hojeStr = new Date().toISOString().split('T')[0];

    // Verificar se já notificou hoje sobre essa prova específica
    for (const alerta of alertasProvas) {
      const jaNotificadoHoje = notificacoes.some(
        (n) =>
          n.tipo === 'prova' &&
          n.metadata?.provaId === alerta.prova.id &&
          n.createdAt.startsWith(hojeStr)
      );

      if (!jaNotificadoHoje) {
        const item: NotificacaoItem = {
          id: `prova_${alerta.prova.id}_${Date.now()}`,
          tipo: 'prova',
          titulo: alerta.titulo,
          mensagem: alerta.mensagem,
          lida: false,
          metadata: {
            provaId: alerta.prova.id,
            disciplinaNome: alerta.prova.disciplinaNome,
            dataProva: alerta.prova.data,
            diasRestantes: alerta.diasRestantes,
          },
          createdAt: new Date().toISOString(),
        };

        setForegroundAlert(item);
        setNotificacoes((prev) => [item, ...prev]);
        dispararNotificacaoNativa(
          item.titulo,
          item.mensagem,
          'prova',
          item.metadata,
          preferences.somHabilitado
        );
        salvarNotificacaoFirestore(user.uid, {
          tipo: item.tipo,
          titulo: item.titulo,
          mensagem: item.mensagem,
          lida: false,
          metadata: item.metadata,
          createdAt: item.createdAt,
        });
      }
    }

    // Verificar alerta de revisão espaçada
    if (alertaRevisao && alertaRevisao.count > 0) {
      const jaNotificadoRevisaoHoje = notificacoes.some(
        (n) => n.tipo === 'revisao' && n.createdAt.startsWith(hojeStr)
      );

      if (!jaNotificadoRevisaoHoje) {
        const item: NotificacaoItem = {
          id: `rev_${Date.now()}`,
          tipo: 'revisao',
          titulo: alertaRevisao.titulo,
          mensagem: alertaRevisao.mensagem,
          lida: false,
          metadata: { cardsCount: alertaRevisao.count },
          createdAt: new Date().toISOString(),
        };

        setForegroundAlert(item);
        setNotificacoes((prev) => [item, ...prev]);
        dispararNotificacaoNativa(
          item.titulo,
          item.mensagem,
          'revisao',
          item.metadata,
          preferences.somHabilitado
        );
        salvarNotificacaoFirestore(user.uid, {
          tipo: item.tipo,
          titulo: item.titulo,
          mensagem: item.mensagem,
          lida: false,
          metadata: item.metadata,
          createdAt: item.createdAt,
        });
      }
    }
  };

  const fecharForegroundAlert = () => {
    setForegroundAlert(null);
  };

  const unreadCount = notificacoes.filter((n) => !n.lida).length;

  return (
    <NotificationContext.Provider
      value={{
        permission,
        fcmToken,
        preferences,
        notificacoes,
        unreadCount,
        foregroundAlert,
        requestPushPermission,
        updatePreferences,
        marcarComoLida,
        marcarTodasComoLidas,
        limparNotificacoes,
        testarNotificacao,
        verificarAlertasEstudo,
        fecharForegroundAlert,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications deve ser usado dentro de um NotificationProvider');
  }
  return context;
};
