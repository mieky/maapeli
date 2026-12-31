/** To so many significant digits: 338485 → 338000. */
export const round = (n: number, digits: number): number => Number(n.toPrecision(digits));
