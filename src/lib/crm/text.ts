/** Text without accents or capitals, to compare what is typed with what is stored. */
export const norm = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
