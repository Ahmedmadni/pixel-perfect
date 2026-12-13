/** Reviewed standard definitions override upstream mistakes, never user customizations.
 * P0300 reference: https://www.obd-codes.com/p0300
 */
export function applyObdCodeCorrections(rows) {
  return rows.map(row => row.code === "P0300"
    ? { ...row, description: "فقد اشتعال (تقطيع) عشوائي أو متعدد في أسطوانات المحرك", category: "P" }
    : row);
}