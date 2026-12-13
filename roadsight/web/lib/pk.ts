const METRES_PER_KM = 1000;

export function formatPk(pk: number): string {
  const totalMetres = Math.round(pk * METRES_PER_KM);
  const km = Math.floor(totalMetres / METRES_PER_KM);
  const metres = totalMetres % METRES_PER_KM;
  return `${km}+${String(metres).padStart(3, '0')}`;
}
