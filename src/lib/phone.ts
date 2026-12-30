// A Bangladeshi mobile number: 01, an operator digit from 3 to 9, then eight more digits.
export function isBangladeshiMobile(localNumber: string): boolean {
    return /^01[3-9]\d{8}$/.test(localNumber);
}
