import React, { useState, useMemo } from 'react';
import { useLixeira } from '../contexts/LixeiraContext';
import { ItemLixeira, TipoItemLixeira } from '../types';
import {
  Trash2,
  RotateCcw,
  AlertTriangle,
  Clock,
  Folder,
  FileText,
  CreditCard,
  GraduationCap,
  Award,
  BookOpen,
  CheckCircle2,
  X,
  Search,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

export const LixeiraView: React.FC = () => {
  const {
    itensLixeira,
    carregandoLixeira,
    restaurarItem,
    excluirParaSempre,
    esvaziarLixeira,
    recarregarLixeira,
  } = useLixeira();

  const [busca, setBusca] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState<string>('Todos');

  // Modais de confirmação
  const [itemParaExcluir, setItemParaExcluir] = useState<ItemLixeira | null>(null);
  const [confirmandoEsvaziar, setConfirmandoEsvaziar] = useState(false);
  const [processando, setProcessando] = useState(false);

  // Mapeamento de ícones e nomes de tipos
  const tiposInfo: Record<TipoItemLixeira, { label: string; icone: any; cor: string }> = {
    disciplina: { label: 'Disciplinas', icone: Folder, cor: 'text-purple-600 dark:text-purple-400' },
    material: { label: 'Materiais (PDFs)', icone: FileText, cor: 'text-blue-600 dark:text-blue-400' },
    flashcard: { label: 'Flashcards', icone: CreditCard, cor: 'text-emerald-600 dark:text-emerald-400' },
    curso: { label: 'Cursos', icone: GraduationCap, cor: 'text-amber-600 dark:text-amber-400' },
    certificado: { label: 'Certificados', icone: Award, cor: 'text-pink-600 dark:text-pink-400' },
    referencia: { label: 'Referências', icone: BookOpen, cor: 'text-indigo-600 dark:text-indigo-400' },
  };

  // Cálculo de dias restantes até exclusão definitiva (30 dias)
  const calcularDiasRestantes = (excluidoEm: string) => {
    const dataExclusao = new Date(excluidoEm).getTime();
    const agora = new Date().getTime();
    const decorridoDias = Math.floor((agora - dataExclusao) / (1000 * 60 * 60 * 24));
    const restantes = Math.max(0, 30 - decorridoDias);
    return restantes;
  };

  // Filtragem
  const itensFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return itensLixeira.filter((item) => {
      const matchBusca =
        !termo ||
        item.nome.toLowerCase().includes(termo) ||
        item.excluidoDe.toLowerCase().includes(termo);
      const matchTipo = tipoFiltro === 'Todos' || item.tipo === tipoFiltro;
      return matchBusca && matchTipo;
    });
  }, [itensLixeira, busca, tipoFiltro]);

  // Agrupamento por tipo
  const grupos = useMemo(() => {
    const map = new Map<TipoItemLixeira, ItemLixeira[]>();
    (Object.keys(tiposInfo) as TipoItemLixeira[]).forEach((t) => map.set(t, []));

    itensFiltrados.forEach((item) => {
      const list = map.get(item.tipo) || [];
      list.push(item);
      map.set(item.tipo, list);
    });

    return Array.from(map.entries()).filter(([_, list]) => list.length > 0);
  }, [itensFiltrados]);

  const handleConfirmarExclusaoDefinitiva = async () => {
    if (!itemParaExcluir) return;
    setProcessando(true);
    try {
      await excluirParaSempre(itemParaExcluir);
      setItemParaExcluir(null);
    } finally {
      setProcessando(false);
    }
  };

  const handleConfirmarEsvaziar = async () => {
    setProcessando(true);
    try {
      await esvaziarLixeira();
      setConfirmandoEsvaziar(false);
    } finally {
      setProcessando(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold mb-2">
            <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            <span>Recuperação e Segurança</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Lixeira
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Itens excluídos ficam salvos aqui por 30 dias antes de serem apagados de vez do sistema.
          </p>
        </div>

        {/* Ações superiores */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => recarregarLixeira()}
            title="Atualizar lixeira"
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {itensLixeira.length > 0 && (
            <button
              onClick={() => setConfirmandoEsvaziar(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/20 transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Esvaziar lixeira</span>
            </button>
          )}
        </div>
      </div>

      {/* Barra de Busca e Filtro de Tipo */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar na lixeira por nome ou origem..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          {busca && (
            <button
              onClick={() => setBusca('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filtro por tipo */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setTipoFiltro('Todos')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              tipoFiltro === 'Todos'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
            }`}
          >
            Todos ({itensLixeira.length})
          </button>
          {(Object.keys(tiposInfo) as TipoItemLixeira[]).map((tipoKey) => {
            const count = itensLixeira.filter((i) => i.tipo === tipoKey).length;
            if (count === 0 && tipoFiltro !== tipoKey) return null;
            return (
              <button
                key={tipoKey}
                onClick={() => setTipoFiltro(tipoKey)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  tipoFiltro === tipoKey
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
                }`}
              >
                {tiposInfo[tipoKey].label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Conteúdo da Lixeira */}
      {carregandoLixeira ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-400">Verificando lixeira e arquivos...</p>
        </div>
      ) : itensLixeira.length === 0 ? (
        <div className="py-20 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            Sua lixeira está vazia
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Nenhum item foi excluído. Se você apagar qualquer disciplina, material, flashcard ou certificado por engano, ele aparecerá aqui com 30 dias para restauração.
          </p>
        </div>
      ) : grupos.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400">
          Nenhum item encontrado com o termo buscado.
        </div>
      ) : (
        <div className="space-y-8">
          {grupos.map(([tipo, itens]) => {
            const info = tiposInfo[tipo];
            const Icon = info.icone;

            return (
              <div key={tipo} className="space-y-4">
                <div className="flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-2">
                  <Icon className={`w-5 h-5 ${info.cor}`} />
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    {info.label}
                  </h3>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                    {itens.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {itens.map((item) => {
                    const diasRestantes = calcularDiasRestantes(item.excluidoEm);
                    const dataFormatada = new Date(item.excluidoEm).toLocaleDateString('pt-BR');

                    return (
                      <div
                        key={item.id}
                        className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-4 hover:border-slate-300 dark:hover:border-slate-700 transition-all group"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white break-words line-clamp-2">
                              {item.nome}
                            </h4>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0">
                              {info.label}
                            </span>
                          </div>

                          <div className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <p className="truncate">
                              <strong>De onde veio:</strong> {item.excluidoDe}
                            </p>
                            <p>
                              <strong>Excluído em:</strong> {dataFormatada}
                            </p>
                          </div>

                          {/* Alerta de contagem regressiva */}
                          <div
                            className={`p-2.5 rounded-xl border text-[11px] flex items-center gap-2 ${
                              diasRestantes <= 5
                                ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
                                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300'
                            }`}
                          >
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {diasRestantes === 0
                                ? 'Será apagado hoje definitivamente.'
                                : `${diasRestantes} ${diasRestantes === 1 ? 'dia restante' : 'dias restantes'} até exclusão definitiva.`}
                            </span>
                          </div>
                        </div>

                        {/* Botões Restaurar e Excluir para sempre */}
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                          <button
                            onClick={() => restaurarItem(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/80 hover:bg-purple-600 text-purple-700 dark:text-purple-300 hover:text-white font-bold text-xs transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Restaurar</span>
                          </button>

                          <button
                            onClick={() => setItemParaExcluir(item)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Excluir para sempre</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL: CONFIRMAÇÃO DE EXCLUSÃO DEFINITIVA */}
      {itemParaExcluir && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="font-black text-lg text-slate-900 dark:text-white">
                Excluir para sempre?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Esta ação é irreversível. O item{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  "{itemParaExcluir.nome}"
                </strong>{' '}
                e todos os seus arquivos serão excluídos permanentemente.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setItemParaExcluir(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                disabled={processando}
                onClick={handleConfirmarExclusaoDefinitiva}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-rose-600/20 cursor-pointer"
              >
                {processando ? 'Excluindo...' : 'Sim, excluir definitivamente'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRMAÇÃO DE ESVAZIAR LIXEIRA */}
      {confirmandoEsvaziar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="font-black text-lg text-slate-900 dark:text-white">
                Esvaziar toda a lixeira?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Você está prestes a excluir permanentemente{' '}
                <strong>{itensLixeira.length} {itensLixeira.length === 1 ? 'item' : 'itens'}</strong>. Nenhum desses itens poderá ser recuperado após essa operação.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setConfirmandoEsvaziar(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                disabled={processando}
                onClick={handleConfirmarEsvaziar}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-rose-600/20 cursor-pointer"
              >
                {processando ? 'Esvaziando...' : 'Sim, esvaziar tudo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
