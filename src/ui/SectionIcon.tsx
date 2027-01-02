/** What the player has: a map for what is known, a medal and a piece of a puzzle. In colours of their own, on the links of the home page and at the top of the pages they lead to. */
const PICTURES = {
  progress: <>
    <path fill="#8fd0ee" d="M1.500 5 8.500 2.500v16.500L1.500 21.500ZM15.500 5l7-2.500v16.500l-7 2.500Z" />
    <path fill="#63b3da" d="m8.500 2.500 7 2.500v16.500l-7-2.500Z" />
    <path fill="#43a866" d="M1.500 9.500 5 7.200l3.500 1.300v6L5.500 17l-4-1.500ZM15.500 12l3-2.800 4 .300v6.300l-3.500 1.700-3.500-2Z" />
    <path fill="#2f8a50" d="m8.500 8.500 3 2-.800 3-2.200 1ZM15.500 12v3.500l-1.700-1.500Z" />
  </>,
  trophies: <>
    <path fill="#d0306a" d="M4.500 1.500h5L13 9.500H8Z" />
    <path fill="#7b4fc9" d="M19.500 1.500h-5L11 9.500h5Z" />
    <circle fill="#e09a12" cx="12" cy="15.500" r="7.500" />
    <circle fill="#ffcf4a" cx="12" cy="15.500" r="5.300" />
    <path fill="#e09a12" d="m12 11.700 1.200 2.500 2.700.300-2 1.900.500 2.700-2.400-1.300-2.400 1.300.500-2.700-2-1.900 2.700-.300Z" />
  </>,
  specials: <path fill="#8d66d6" d="M3 7h5.700a3.300 3.300 0 1 1 5.600 0H18v4.700a3.300 3.300 0 1 1 0 5.600V22h-5a2.700 2.700 0 1 0-5 0H3Z" />,
};
export type Section = keyof typeof PICTURES;
export const SectionIcon = ({ of }: { of: Section }) => <svg className="section-icon" viewBox="0 0 24 24" aria-hidden="true">{PICTURES[of]}</svg>;
