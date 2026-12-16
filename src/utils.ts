export function someUndefined(...args: unknown[]): boolean {
  return args.some((v) => v === undefined);
}

export function isRequired<T>(value: T | undefined | null, name: string): T {
  if (value === undefined || value === null) {
    throw new Error(`${name} is required`);
  }
  return value;
}
