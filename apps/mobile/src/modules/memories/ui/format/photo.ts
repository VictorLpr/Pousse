/** « 1 photo gardée », « 4 photos gardées ». */
export function photoCountLabel(count: number): string {
  const plural = count > 1 ? 's' : '';
  return `${count} photo${plural} gardée${plural}`;
}
