function csvCell(value: string | number | null) {
  const text = String(value ?? "");
  const protectedText = typeof value === "string" && /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + protectedText.replaceAll('"', '""') + '"';
}

export function downloadHistoryCsv(filename: string, headers: string[], rows: (string | number | null)[][]) {
  const csv = [headers, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
