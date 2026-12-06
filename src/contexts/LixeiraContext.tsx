import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  deleteField,
} from 'firebase/firestore';
import { db } from '../firebase';
import { ItemLixeira, TipoItemLixeira } from '../types';

interface DesfazerToastState {
  id: string;
  tipo: TipoItemLixeira;
  nome: string;
  disciplinaId?: string;
  contagemRegressiva: number;
}

interface LixeiraContextType {
  itensLixeira: ItemLixeira[];
  carregandoLixeira: boolean;
  toastDesfazer: DesfazerToastState | null;
  moverParaLixeira: (
    tipo: TipoItemLixeira,
    id: string,
    nome: string,
    deOnde: string,
    disciplinaId?: string
  ) => Promise<void>;
  desfazerUltimaExclusao: () => Promise<void>;
  fecharToastDesfazer: () => void;
  restaurarItem: (item: ItemLixeira) => Promise<void>;
  excluirParaSempre: (item: ItemLixeira) => Promise<void>;
  esvaziarLixeira: () => Promise<void>;
  recarregarLixeira: () => Promise<void>;
}

const LixeiraContext = createContext<LixeiraContextType | undefined>(undefined);

export const LixeiraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [itensLixeira, setItensLixeira] = useState<ItemLixeira[]>([]);
  const [carregandoLixeira, setCarregandoLixeira] = useState(false);
  const [toastDesfazer, setToastDesfazer] = useState<DesfazerToastState | null>(null);

  // Timer para o aviso de 10 segundos com botão Desfazer
  useEffect(() => {
    if (!toastDesfazer) return;

    if (toastDesfazer.contagemRegressiva <= 0) {
      setToastDesfazer(null);
      return;
    }

    const timer = setInterval(() => {
      setToastDesfazer((prev) =>
        prev
          ? prev.contagemRegressiva <= 1
            ? null
            : { ...prev, contagemRegressiva: prev.contagemRegressiva - 1 }
          : null
      );
    }, 1000);

    return () => clearInterval(timer);
  }, [toastDesfazer]);

  // Recarregar itens da lixeira e expurgar itens com > 30 dias automaticamente
  const recarregarLixeira = async () => {
    if (!user) {
      setItensLixeira([]);
      return;
    }

    try {
      setCarregandoLixeira(true);
      const agora = new Date().getTime();
      const limite30DiasMs = 30 * 24 * 60 * 60 * 1000;
      const coletados: ItemLixeira[] = [];

      // 1. Disciplinas
      const discSnap = await getDocs(collection(db, 'users', user.uid, 'disciplinas'));
      for (const d of discSnap.docs) {
        const data = d.data();
        if (data.excluidoEm) {
          const diffMs = agora - new Date(data.excluidoEm).getTime();
          if (diffMs > limite30DiasMs) {
            // Apagar de vez automaticamente
            await deleteDoc(d.ref);
          } else {
            coletados.push({
              id: d.id,
              tipo: 'disciplina',
              nome: data.nome || 'Disciplina sem nome',
              excluidoDe: data.excluidoDe || 'Painel de Disciplinas',
              excluidoEm: data.excluidoEm,
              dadosOriginais: data,
            });
          }
        }

        // Subcoleções: Materiais e Flashcards
        try {
          const matSnap = await getDocs(collection(db, 'users', user.uid, 'disciplinas', d.id, 'materiais'));
          for (const m of matSnap.docs) {
            const mData = m.data();
            if (mData.excluidoEm) {
              const diffMs = agora - new Date(mData.excluidoEm).getTime();
              if (diffMs > limite30DiasMs) {
                await deleteDoc(m.ref);
              } else {
                coletados.push({
                  id: m.id,
                  tipo: 'material',
                  nome: mData.titulo || 'Material',
                  excluidoDe: mData.excluidoDe || `Disciplina: ${data.nome}`,
                  excluidoEm: mData.excluidoEm,
                  disciplinaId: d.id,
                  dadosOriginais: mData,
                });
              }
            }
          }

          const cardSnap = await getDocs(collection(db, 'users', user.uid, 'disciplinas', d.id, 'cards'));
          for (const c of cardSnap.docs) {
            const cData = c.data();
            if (cData.excluidoEm) {
              const diffMs = agora - new Date(cData.excluidoEm).getTime();
              if (diffMs > limite30DiasMs) {
                await deleteDoc(c.ref);
              } else {
                coletados.push({
                  id: c.id,
                  tipo: 'flashcard',
                  nome: cData.pergunta || 'Flashcard',
                  excluidoDe: cData.excluidoDe || `Disciplina: ${data.nome}`,
                  excluidoEm: cData.excluidoEm,
                  disciplinaId: d.id,
                  dadosOriginais: cData,
                });
              }
            }
          }
        } catch {
          // ignore subcollection err
        }
      }

      // 2. Cursos
      try {
        const cursosSnap = await getDocs(collection(db, 'users', user.uid, 'cursos'));
        for (const c of cursosSnap.docs) {
          const cData = c.data();
          if (cData.excluidoEm) {
            const diffMs = agora - new Date(cData.excluidoEm).getTime();
            if (diffMs > limite30DiasMs) {
              await deleteDoc(c.ref);
            } else {
              coletados.push({
                id: c.id,
                tipo: 'curso',
                nome: cData.curso || 'Curso',
                excluidoDe: cData.excluidoDe || 'Meus Cursos',
                excluidoEm: cData.excluidoEm,
                dadosOriginais: cData,
              });
            }
          }
        }
      } catch {
        // ignore
      }

      // 3. Certificados
      try {
        const certsSnap = await getDocs(collection(db, 'users', user.uid, 'certificados'));
        for (const cert of certsSnap.docs) {
          const certData = cert.data();
          if (certData.excluidoEm) {
            const diffMs = agora - new Date(certData.excluidoEm).getTime();
            if (diffMs > limite30DiasMs) {
              await deleteDoc(cert.ref);
            } else {
              coletados.push({
                id: cert.id,
                tipo: 'certificado',
                nome: certData.tituloCurso || 'Certificado',
                excluidoDe: certData.excluidoDe || 'Certificados',
                excluidoEm: certData.excluidoEm,
                dadosOriginais: certData,
              });
            }
          }
        }
      } catch {
        // ignore
      }

      // 4. Referências Acadêmicas
      try {
        const refsSnap = await getDocs(collection(db, 'users', user.uid, 'referencias'));
        for (const r of refsSnap.docs) {
          const rData = r.data();
          if (rData.excluidoEm) {
            const diffMs = agora - new Date(rData.excluidoEm).getTime();
            if (diffMs > limite30DiasMs) {
              await deleteDoc(r.ref);
            } else {
              coletados.push({
                id: r.id,
                tipo: 'referencia',
                nome: rData.titulo || 'Referência Acadêmica',
                excluidoDe: rData.excluidoDe || 'Pesquisa Científica',
                excluidoEm: rData.excluidoEm,
                dadosOriginais: rData,
              });
            }
          }
        }
      } catch {
        // ignore
      }

      // Ordenar por data de exclusão (mais recente primeiro)
      coletados.sort((a, b) => new Date(b.excluidoEm).getTime() - new Date(a.excluidoEm).getTime());
      setItensLixeira(coletados);
    } catch (err) {
      console.warn('Erro ao carregar itens da lixeira:', err);
    } finally {
      setCarregandoLixeira(false);
    }
  };

  useEffect(() => {
    recarregarLixeira();
  }, [user]);

  // Soft delete: move para lixeira
  const moverParaLixeira = async (
    tipo: TipoItemLixeira,
    id: string,
    nome: string,
    deOnde: string,
    disciplinaId?: string
  ) => {
    if (!user) return;

    const agora = new Date().toISOString();

    try {
      if (tipo === 'disciplina') {
        await updateDoc(doc(db, 'users', user.uid, 'disciplinas', id), {
          excluidoEm: agora,
          excluidoDe: deOnde,
        });
      } else if (tipo === 'material' && disciplinaId) {
        await updateDoc(doc(db, 'users', user.uid, 'disciplinas', disciplinaId, 'materiais', id), {
          excluidoEm: agora,
          excluidoDe: deOnde,
        });
      } else if (tipo === 'flashcard' && disciplinaId) {
        await updateDoc(doc(db, 'users', user.uid, 'disciplinas', disciplinaId, 'cards', id), {
          excluidoEm: agora,
          excluidoDe: deOnde,
        });
      } else if (tipo === 'curso') {
        await updateDoc(doc(db, 'users', user.uid, 'cursos', id), {
          excluidoEm: agora,
          excluidoDe: deOnde,
        });
      } else if (tipo === 'certificado') {
        await updateDoc(doc(db, 'users', user.uid, 'certificados', id), {
          excluidoEm: agora,
          excluidoDe: deOnde,
        });
      } else if (tipo === 'referencia') {
        await updateDoc(doc(db, 'users', user.uid, 'referencias', id), {
          excluidoEm: agora,
          excluidoDe: deOnde,
        });
      }

      // Adiciona na lista local da lixeira
      setItensLixeira((prev) => [
        {
          id,
          tipo,
          nome,
          excluidoDe: deOnde,
          excluidoEm: agora,
          disciplinaId,
        },
        ...prev,
      ]);

      // Ativa Toast Desfazer por 10 segundos
      setToastDesfazer({
        id,
        tipo,
        nome,
        disciplinaId,
        contagemRegressiva: 10,
      });
    } catch (err) {
      console.error('Erro ao mover para a lixeira:', err);
    }
  };

  // Desfazer última exclusão
  const desfazerUltimaExclusao = async () => {
    if (!toastDesfazer || !user) return;
    const { id, tipo, disciplinaId } = toastDesfazer;
    const itemFake: ItemLixeira = {
      id,
      tipo,
      nome: toastDesfazer.nome,
      excluidoDe: '',
      excluidoEm: '',
      disciplinaId,
    };
    await restaurarItem(itemFake);
    setToastDesfazer(null);
  };

  const fecharToastDesfazer = () => {
    setToastDesfazer(null);
  };

  // Restaurar item
  const restaurarItem = async (item: ItemLixeira) => {
    if (!user) return;

    try {
      if (item.tipo === 'disciplina') {
        await updateDoc(doc(db, 'users', user.uid, 'disciplinas', item.id), {
          excluidoEm: deleteField(),
          excluidoDe: deleteField(),
        });
      } else if (item.tipo === 'material' && item.disciplinaId) {
        // Se a disciplina de origem também estiver na lixeira, restaura as duas!
        await updateDoc(doc(db, 'users', user.uid, 'disciplinas', item.disciplinaId), {
          excluidoEm: deleteField(),
          excluidoDe: deleteField(),
        });
        await updateDoc(doc(db, 'users', user.uid, 'disciplinas', item.disciplinaId, 'materiais', item.id), {
          excluidoEm: deleteField(),
          excluidoDe: deleteField(),
        });
      } else if (item.tipo === 'flashcard' && item.disciplinaId) {
        // Se a disciplina de origem estiver na lixeira, restaura as duas!
        await updateDoc(doc(db, 'users', user.uid, 'disciplinas', item.disciplinaId), {
          excluidoEm: deleteField(),
          excluidoDe: deleteField(),
        });
        await updateDoc(doc(db, 'users', user.uid, 'disciplinas', item.disciplinaId, 'cards', item.id), {
          excluidoEm: deleteField(),
          excluidoDe: deleteField(),
        });
      } else if (item.tipo === 'curso') {
        await updateDoc(doc(db, 'users', user.uid, 'cursos', item.id), {
          excluidoEm: deleteField(),
          excluidoDe: deleteField(),
        });
      } else if (item.tipo === 'certificado') {
        await updateDoc(doc(db, 'users', user.uid, 'certificados', item.id), {
          excluidoEm: deleteField(),
          excluidoDe: deleteField(),
        });
      } else if (item.tipo === 'referencia') {
        await updateDoc(doc(db, 'users', user.uid, 'referencias', item.id), {
          excluidoEm: deleteField(),
          excluidoDe: deleteField(),
        });
      }

      setItensLixeira((prev) => prev.filter((i) => i.id !== item.id));
    } catch (err) {
      console.error('Erro ao restaurar item da lixeira:', err);
    }
  };

  // Excluir para sempre (definitivo)
  const excluiParaSempreDoc = async (item: ItemLixeira) => {
    if (!user) return;
    if (item.tipo === 'disciplina') {
      await deleteDoc(doc(db, 'users', user.uid, 'disciplinas', item.id));
    } else if (item.tipo === 'material' && item.disciplinaId) {
      await deleteDoc(doc(db, 'users', user.uid, 'disciplinas', item.disciplinaId, 'materiais', item.id));
    } else if (item.tipo === 'flashcard' && item.disciplinaId) {
      await deleteDoc(doc(db, 'users', user.uid, 'disciplinas', item.disciplinaId, 'cards', item.id));
    } else if (item.tipo === 'curso') {
      await deleteDoc(doc(db, 'users', user.uid, 'cursos', item.id));
    } else if (item.tipo === 'certificado') {
      await deleteDoc(doc(db, 'users', user.uid, 'certificados', item.id));
    } else if (item.tipo === 'referencia') {
      await deleteDoc(doc(db, 'users', user.uid, 'referencias', item.id));
    }
  };

  const excluirParaSempre = async (item: ItemLixeira) => {
    try {
      await excluiParaSempreDoc(item);
      setItensLixeira((prev) => prev.filter((i) => i.id !== item.id));
    } catch (err) {
      console.error('Erro ao excluir definitivamente:', err);
    }
  };

  // Esvaziar lixeira completamente
  const esvaziarLixeira = async () => {
    try {
      for (const item of itensLixeira) {
        await excluiParaSempreDoc(item);
      }
      setItensLixeira([]);
    } catch (err) {
      console.error('Erro ao esvaziar lixeira:', err);
    }
  };

  return (
    <LixeiraContext.Provider
      value={{
        itensLixeira,
        carregandoLixeira,
        toastDesfazer,
        moverParaLixeira,
        desfazerUltimaExclusao,
        fecharToastDesfazer,
        restaurarItem,
        excluirParaSempre,
        esvaziarLixeira,
        recarregarLixeira,
      }}
    >
      {children}
    </LixeiraContext.Provider>
  );
};

export const useLixeira = () => {
  const context = useContext(LixeiraContext);
  if (!context) {
    throw new Error('useLixeira deve ser usado dentro de um LixeiraProvider');
  }
  return context;
};
