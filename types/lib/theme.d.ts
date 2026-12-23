/** @param {string} one @param {string} other */
export function contrast(one: string, other: string): number;
/** @param {{ ink: string, paper: string, surfaces?: string[], current: { secondary: string, border: string } }} colours
 * @returns {{ secondary: string, border: string }} */
export function tintFromText({ ink, paper, surfaces, current }: {
    ink: string;
    paper: string;
    surfaces?: string[];
    current: {
        secondary: string;
        border: string;
    };
}): {
    secondary: string;
    border: string;
};
