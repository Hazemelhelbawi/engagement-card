function escapeCell(value: string) {
  let cell = value ?? "";
  if (/^[=+\-\t\r]/.test(cell)) cell = `'${cell}`;
  if (/[",\n\r]/.test(cell)) return `"${cell.replace(/"/g, '""')}"`;
  return cell;
}

export function toCsv(headers: string[], rows: string[][]) {
  const lines = [headers, ...rows].map((row) => row.map((value) => escapeCell(value)).join(","));
  return `\uFEFF${lines.join("\r\n")}`;
}
