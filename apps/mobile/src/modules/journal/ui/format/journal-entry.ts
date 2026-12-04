/** « 1 souvenir gardé », « 3 souvenirs gardés ». */
export function memoryCountLabel(count: number): string {
  const plural = count > 1 ? 's' : '';
  return `${count} souvenir${plural} gardé${plural}`;
}
