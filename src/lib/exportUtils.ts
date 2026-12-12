import type {
  ChecklistRecord,
  OwnedProductRecord,
  ProviderQuoteRecord,
  ServiceHistoryRecord,
  UserProfile,
} from '../types/homenext';

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportChecklistAsMarkdown(checklist: ChecklistRecord): void {
  const doneCount = checklist.items.filter((i) => i.done).length;
  const totalCount = checklist.items.length;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const lines = [
    `# ${checklist.title}`,
    `Category: ${checklist.category}`,
    `Decision State: ${checklist.decisionState.replace(/_/g, ' ')}`,
    checklist.reminderDate ? `Reminder Date: ${checklist.reminderDate}` : '',
    `Progress: ${doneCount}/${totalCount} (${pct}%)`,
    '',
    checklist.summary ? `Summary:\n${checklist.summary}\n` : '',
    '## Checklist Tasks',
    ...checklist.items.map((item) => `- [${item.done ? 'x' : ' '}] (${item.phase}) ${item.label}`),
  ].filter(Boolean);

  const slug = checklist.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'checklist';
  downloadTextFile(`homenext-${slug}.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
}

export function exportServiceHistoryAsCsv(records: ServiceHistoryRecord[]): void {
  const headers = [
    'Service Date',
    'Category',
    'Previous Problem',
    'Work Performed',
    'Products Used',
    'Important Instructions',
    'Warranty Details',
    'Future Notes',
    'Cost Paid',
    'Currency',
  ];

  const escapeCsv = (val: unknown) => {
    const raw = String(val ?? '');
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const rows = records.map((r) =>
    [
      r.serviceDate,
      r.category,
      r.previousProblem,
      r.workPerformed,
      r.productsUsed,
      r.importantInstructions,
      r.warrantyDetails,
      r.futureNotes,
      r.costPaid,
      r.currency,
    ]
      .map(escapeCsv)
      .join(',')
  );

  downloadTextFile(
    `homenext-service-history-${new Date().toISOString().slice(0, 10)}.csv`,
    [headers.join(','), ...rows].join('\n'),
    'text/csv;charset=utf-8'
  );
}

export function exportAllDataAsJson(data: {
  profile: UserProfile;
  serviceHistory: ServiceHistoryRecord[];
  checklists: ChecklistRecord[];
  ownedProducts: OwnedProductRecord[];
  providerQuotes: ProviderQuoteRecord[];
}): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    application: 'HomeNext',
    ...data,
  };
  downloadTextFile(
    `homenext-data-export-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8'
  );
}
