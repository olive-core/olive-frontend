export const PHONE_LENGTH = 11;

// Every phone box starts empty: the doctor types the whole number, 01 included.
export function emptyPhone(): string[] {
    return Array(PHONE_LENGTH).fill("");
}

// A Bangladeshi mobile number: 01, an operator digit from 3 to 9, then eight more digits.
export function isBangladeshiMobile(localNumber: string): boolean {
    return /^01[3-9]\d{8}$/.test(localNumber);
}
