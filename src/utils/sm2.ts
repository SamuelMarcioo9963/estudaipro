/**
 * Implementação do algoritmo SuperMemo SM-2 para repetição espaçada
 * Qualidade de resposta:
 * 0 ou 1: Errei totalmente (Blackout)
 * 2: Errei, mas a resposta pareceu familiar (Difícil)
 * 3: Acertei com grande esforço (Regular)
 * 4: Acertei após certa hesitação (Bom)
 * 5: Resposta perfeita e imediata (Fácil)
 */

export interface SM2Input {
  repeticoes: number;
  intervalo: number; // dias
  facilidade: number; // EF (Easiness Factor, default 2.5)
  qualidade: number; // 0 a 5
}

export interface SM2Output {
  repeticoes: number;
  intervalo: number;
  facilidade: number;
  proximaRevisao: string; // ISO String
}

export function calcularSM2({
  repeticoes,
  intervalo,
  facilidade,
  qualidade,
}: SM2Input): SM2Output {
  let novoRepeticoes = repeticoes;
  let novoIntervalo = intervalo;
  let novoFacilidade = facilidade;

  if (qualidade >= 3) {
    if (novoRepeticoes === 0) {
      novoIntervalo = 1;
    } else if (novoRepeticoes === 1) {
      novoIntervalo = 6;
    } else {
      novoIntervalo = Math.round(intervalo * facilidade);
    }
    novoRepeticoes += 1;
  } else {
    novoRepeticoes = 0;
    novoIntervalo = 1; // Reinicia ciclo de aprendizado
  }

  // Fórmula SM-2 para atualização do fator de facilidade (EF)
  novoFacilidade = facilidade + (0.1 - (5 - qualidade) * (0.08 + (5 - qualidade) * 0.02));
  if (novoFacilidade < 1.3) {
    novoFacilidade = 1.3; // Mínimo absoluto para evitar estagnação
  }

  const dataAtual = new Date();
  dataAtual.setDate(dataAtual.getDate() + novoIntervalo);

  return {
    repeticoes: novoRepeticoes,
    intervalo: novoIntervalo,
    facilidade: Number(novoFacilidade.toFixed(2)),
    proximaRevisao: dataAtual.toISOString(),
  };
}
