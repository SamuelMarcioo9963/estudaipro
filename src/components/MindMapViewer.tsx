import React, { useState, useRef } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  ChevronDown,
  ChevronRight,
  Sparkles,
  Layers,
  BookOpen,
} from 'lucide-react';
import { MapaMentalNode } from '../types';

interface MindMapViewerProps {
  mapa: MapaMentalNode;
  titulo?: string;
}

export const MindMapViewer: React.FC<MindMapViewerProps> = ({ mapa, titulo }) => {
  const [zoom, setZoom] = useState(1);
  const [ramosRecolhidos, setRamosRecolhidos] = useState<Record<string, boolean>>({});
  const containerRef = useRef<HTMLDivElement>(null);

  const toggleRamo = (ramoId: string) => {
    setRamosRecolhidos((prev) => ({
      ...prev,
      [ramoId]: !prev[ramoId],
    }));
  };

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.15, 2));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.15, 0.6));
  const handleResetZoom = () => setZoom(1);

  // Baixar como imagem (cria SVG serializado e dispara download)
  const handleBaixarImagem = () => {
    if (!containerRef.current) return;
    const content = containerRef.current.innerHTML;
    const blob = new Blob([
      `<?xml version="1.0" encoding="utf-8"?>
      <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
        <foreignObject width="100%" height="100%">
          <div xmlns="http://www.w3.org/1999/xhtml" style="font-family: system-ui, sans-serif; background: #0f172a; color: white; padding: 40px;">
            ${content}
          </div>
        </foreignObject>
      </svg>`
    ], { type: 'image/svg+xml;charset=utf-8' });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mapa_mental_${(titulo || mapa.temaCentral || 'material').toLowerCase().replace(/\s+/g, '_')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 overflow-hidden shadow-xs space-y-3">
      {/* Barra de Ferramentas: Zoom, Reset, Baixar imagem */}
      <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white">
              Mapa Mental em Árvore
            </h3>
            <p className="text-[10px] text-slate-400">
              Tema central, ramos conceituais e páginas de origem
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleZoomOut}
            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            title="Diminuir zoom"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 px-1.5">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={handleZoomIn}
            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            title="Aumentar zoom"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={handleResetZoom}
            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            title="Resetar zoom"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-slate-200 dark:bg-slate-800 mx-1" />

          <button
            onClick={handleBaixarImagem}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs cursor-pointer transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Baixar como imagem</span>
          </button>
        </div>
      </div>

      {/* Área do Mapa Mental com suporte a Zoom e Ramos Recolhíveis */}
      <div className="p-6 overflow-x-auto min-h-[420px] flex items-center justify-center">
        <div
          ref={containerRef}
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'top center',
            transition: 'transform 0.2s ease-out',
          }}
          className="w-full max-w-4xl py-4"
        >
          {/* Nodo Raiz (Tema Central) */}
          <div className="flex flex-col items-center">
            <div className="px-6 py-4 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-xl shadow-purple-600/20 text-center max-w-md border border-purple-400/30">
              <span className="text-[10px] font-black uppercase tracking-wider text-purple-200 block mb-1">
                Tema Central
              </span>
              <h4 className="font-black text-sm sm:text-base leading-tight">
                {mapa.temaCentral || titulo || 'Conteúdo Principal'}
              </h4>
            </div>

            {/* Linha vertical para os tópicos */}
            <div className="w-0.5 h-8 bg-purple-300 dark:bg-purple-800" />
          </div>

          {/* Ramos dos Tópicos */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {(mapa.topicos || []).map((topico, idx) => {
              const topicoId = `topico_${idx}`;
              const recolhido = ramosRecolhidos[topicoId];
              const temSubtopicos = topico.subtopicos && topico.subtopicos.length > 0;

              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden transition-all hover:border-purple-300 dark:hover:border-purple-700"
                >
                  {/* Cabeçalho do Tópico (Ramo Principal) */}
                  <div
                    onClick={() => temSubtopicos && toggleRamo(topicoId)}
                    className={`p-3.5 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 ${
                      temSubtopicos ? 'cursor-pointer hover:bg-slate-100/60 dark:hover:bg-slate-800/40' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-lg bg-purple-100 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center text-xs font-black shrink-0">
                        {idx + 1}
                      </div>
                      <h5 className="font-extrabold text-xs text-slate-900 dark:text-white truncate">
                        {topico.titulo}
                      </h5>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {topico.pagina && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                          p. {topico.pagina}
                        </span>
                      )}
                      {temSubtopicos && (
                        <span className="text-slate-400">
                          {recolhido ? (
                            <ChevronRight className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Subtópicos Expansíveis */}
                  {!recolhido && temSubtopicos && (
                    <div className="p-3 space-y-2 bg-white dark:bg-slate-900">
                      {topico.subtopicos?.map((sub, sIdx) => (
                        <div
                          key={sIdx}
                          className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800/60 space-y-1 text-xs"
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              • {sub.titulo}
                            </span>
                            {sub.pagina && (
                              <span className="text-[9px] font-semibold text-slate-400 shrink-0">
                                p. {sub.pagina}
                              </span>
                            )}
                          </div>
                          {sub.detalhe && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 pl-3 leading-relaxed">
                              {sub.detalhe}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
