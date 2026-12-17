/** Accept the same keys the workshop actually offers, including newly added takes. */
export function readVariant<T extends Record<string, string>>(
  choices: T, requested: string | null, fallback: keyof T & string,
): keyof T & string {
  return requested !== null && Object.hasOwn(choices, requested)
    ? requested as keyof T & string
    : fallback;
}
