// Repris de BentoPDF (https://github.com/alam00000/bentopdf), fichier src/js/utils/split-pdf-helpers.ts
// Copyright (C) BentoPDF contributors — AGPL-3.0-only.
// Modifications (07/12/2026, Ramira) : passage en JavaScript, sans qpdf ; message d'erreur rendu par l'appelant.
// SPDX-License-Identifier: AGPL-3.0-only

export function parseRangeGroups(input, totalPages) {
  const groups = [];
  const indices = [];
  for (const range of input.split(',')) {
    const trimmedRange = range.trim();
    if (!trimmedRange) continue;
    const groupIndices = [];
    if (trimmedRange.includes('-')) {
      const [start, end] = trimmedRange.split('-').map((x) => Number(x.trim()));
      if (isNaN(start) || isNaN(end) || start < 1 || end > totalPages || start > end) continue;
      for (let i = start; i <= end; i++) groupIndices.push(i - 1);
    } else {
      const pageNum = Number(trimmedRange);
      if (isNaN(pageNum) || pageNum < 1 || pageNum > totalPages) continue;
      groupIndices.push(pageNum - 1);
    }
    if (groupIndices.length > 0) {
      groups.push(groupIndices);
      indices.push(...groupIndices);
    }
  }
  return { groups, indices };
}

export function allPagesIndices(totalPages) {
  return Array.from({ length: totalPages }, (_, i) => i);
}

export function nTimesGroups(nValue, totalPages) {
  const groups = [];
  const numSplits = Math.ceil(totalPages / nValue);
  for (let i = 0; i < numSplits; i++) {
    const startPage = i * nValue;
    const endPage = Math.min(startPage + nValue - 1, totalPages - 1);
    groups.push(Array.from({ length: endPage - startPage + 1 }, (_, idx) => startPage + idx));
  }
  return groups;
}

export function groupFilename(group, prefix = '') {
  const minPage = Math.min(...group) + 1;
  const maxPage = Math.max(...group) + 1;
  return prefix + (minPage === maxPage ? `page-${minPage}.pdf` : `pages-${minPage}-${maxPage}.pdf`);
}
