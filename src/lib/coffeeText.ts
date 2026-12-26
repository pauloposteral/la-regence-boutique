/** @example placeName("Campestre-MG") // "Campestre, MG" */
export const placeName = (text: string) => text.replace(/\s*-\s*([A-Z]{2})$/, ", $1");
/** @example altitude("1370m") // "1.370 m" */
export const altitude = (text: string) => text.replace(/^(\d{1,2})\.?(\d{3})\s*m$/i, "$1.$2 m");
