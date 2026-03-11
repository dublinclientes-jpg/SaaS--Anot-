/**
 * CSV Export utility for Anotô dashboards
 */

type CsvRow = Record<string, string | number | boolean | null | undefined>;

interface ExportOptions {
  filename: string;
  headers?: Record<string, string>; // key -> display label
}

function escapeCSV(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportToCSV(rows: CsvRow[], options: ExportOptions) {
  if (rows.length === 0) return;

  const keys = options.headers
    ? Object.keys(options.headers)
    : Object.keys(rows[0]);

  const headerLabels = keys.map((k) =>
    escapeCSV(options.headers?.[k] ?? k)
  );

  const csvLines = [
    headerLabels.join(","),
    ...rows.map((row) =>
      keys.map((k) => escapeCSV(row[k])).join(",")
    ),
  ];

  const bom = "\uFEFF"; // UTF-8 BOM for Excel compatibility
  const blob = new Blob([bom + csvLines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${options.filename}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
