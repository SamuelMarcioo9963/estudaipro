import React, { useState, useEffect } from 'react';
import {
  History,
  FolderArchive,
  BookOpen,
  Calendar,
  ChevronRight,
  Sparkles,
  Layers,
  ArrowLeft,
  GraduationCap,
} from 'lucide-react';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { Disciplina, Periodo } from '../types';

interface HistoricoViewProps {
  onSelectDisciplina: (disciplina: Disciplina) => void;
  onBackToDashboard?: () => void;
}

export const HistoricoView: React.FC<HistoricoViewProps> = ({
  onSelectDisciplina,
  onBackToDashboard,
}) => {
  const { user } = useAuth();
  const [periodosAnteriores, setPeriodosAnteriores] = useState<Periodo[]>([]);
  const [disciplinasPorPeriodo, setDisciplinasPorPeriodo] = useState<{
    [periodoId: string]: Disciplina[];
  }>({});
  const [disciplinasSemPeriodo, setDisciplinasSemPeriodo] = useState<Disciplina[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const carregarHistorico = async () => {
      setLoading(true);
      try {
        const uid = user.uid;

        // 1. Carregar períodos
        const periodosSnap = await getDocs(
          collection(db, 'users', uid, 'periodos')
        );
        const pList: Periodo[] = [];
        periodosSnap.forEach((doc) => {
          const data = doc.data();
          pList.push({
            id: doc.id,
            nome: data.nome || 'Período',
            dataInicio: data.dataInicio,
            dataFim: data.dataFim,
            atual: data.atual ?? false,
            criadoEm: data.criadoEm || '',
          });
        });

        // Ordenar decrescente (mais recentes primeiro)
        pList.sort((a, b) => {
          if (a.criadoEm && b.criadoEm) {
            return b.criadoEm.localeCompare(a.criadoEm);
          }
          return b.nome.localeCompare(a.nome);
        });

        // Filtrar apenas períodos arquivados (não atuais)
        const anteriores = pList.filter((p) => !p.atual);
        setPeriodosAnteriores(anteriores);

        // 2. Carregar todas as disciplinas
        const discSnap = await getDocs(
          collection(db, 'users', uid, 'disciplinas')
        );
        const discList: Disciplina[] = [];
        discSnap.forEach((doc) => {
          discList.push({
            id: doc.id,
            ...(doc.data() as Omit<Disciplina, 'id'>),
          });
        });

        // Mapear disciplinas para cada período
        const mapa: { [periodoId: string]: Disciplina[] } = {};
        const semPeriodo: Disciplina[] = [];

        for (const disc of discList) {
          // Tentar associar por periodoId ou nome
          const pCorrespondente = anteriores.find(
            (p) => p.id === disc.periodoId || p.nome === disc.periodo
          );

          if (pCorrespondente) {
            if (!mapa[pCorrespondente.id]) mapa[pCorrespondente.id] = [];
            mapa[pCorrespondente.id].push(disc);
          }
        }

        setDisciplinasPorPeriodo(mapa);
      } catch (err) {
        console.error('Erro ao carregar histórico de períodos:', err);
      } finally {
        setLoading(false);
      }
    };

    carregarHistorico();
  }, [user]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <History className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              Histórico de Períodos
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Consulte disciplinas de semestres anteriores em ordem decrescente com todos os materiais, conversas com o Tutor e flashcards preservados.
            </p>
          </div>
        </div>

        {onBackToDashboard && (
          <button
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Painel</span>
          </button>
        )}
      </div>

      {/* Conteúdo */}
      {loading ? (
        <div className="space-y-4">
          <div className="h-32 rounded-3xl bg-slate-200/60 dark:bg-slate-800/60 animate-pulse" />
          <div className="h-32 rounded-3xl bg-slate-200/60 dark:bg-slate-800/60 animate-pulse" />
        </div>
      ) : periodosAnteriores.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto">
            <FolderArchive className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Nenhum período anterior no histórico
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Quando você concluir o semestre atual, utilize o botão <strong>"Encerrar período e começar o próximo"</strong> no Painel. As disciplinas antigas serão arquivadas aqui com todo o conteúdo e acesso completo mantido.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {periodosAnteriores.map((periodo) => {
            const discs = disciplinasPorPeriodo[periodo.id] || [];

            return (
              <section
                key={periodo.id}
                className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5"
              >
                {/* Cabeçalho do Período */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-xl bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 font-black text-sm">
                      {periodo.nome}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      {discs.length} {discs.length === 1 ? 'disciplina cursada' : 'disciplinas cursadas'}
                    </span>
                  </div>

                  {(periodo.dataInicio || periodo.dataFim) && (
                    <div className="text-xs text-slate-400 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        {periodo.dataInicio ? new Date(periodo.dataInicio + 'T00:00:00').toLocaleDateString('pt-BR') : 'Início'}
                        {' → '}
                        {periodo.dataFim ? new Date(periodo.dataFim + 'T00:00:00').toLocaleDateString('pt-BR') : 'Término'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Grid de Disciplinas do Período */}
                {discs.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">
                    Nenhuma disciplina arquivada vinculada a este período.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {discs.map((disc) => (
                      <div
                        key={disc.id}
                        onClick={() => onSelectDisciplina(disc)}
                        className="group p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-750 hover:border-purple-300 dark:hover:border-purple-800 transition-all cursor-pointer shadow-xs hover:shadow-md flex flex-col justify-between relative overflow-hidden"
                      >
                        <div
                          className="absolute top-0 left-0 right-0 h-1.5"
                          style={{ backgroundColor: disc.cor || '#9333ea' }}
                        />

                        <div className="space-y-2 pt-1">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors line-clamp-1">
                              {disc.nome}
                            </h4>
                            <div
                              className="w-3 h-3 rounded-full shrink-0 mt-1"
                              style={{ backgroundColor: disc.cor || '#9333ea' }}
                            />
                          </div>

                          {disc.professor && (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Prof. {disc.professor}
                            </p>
                          )}
                        </div>

                        <div className="pt-3 mt-3 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-xs">
                          <span className="text-[11px] text-slate-500 flex items-center gap-1">
                            <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                            <span>Materiais & Tutor</span>
                          </span>

                          <span className="font-semibold text-purple-600 dark:text-purple-400 flex items-center gap-0.5 group-hover:translate-x-1 transition-transform">
                            <span>Abrir</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
