export function hashPin(pin: string): Promise<string>;
export function verifyPin(pin: string, stored: string): Promise<boolean>;
