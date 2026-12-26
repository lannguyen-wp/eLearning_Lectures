export interface H5PCardContent {
  front: string;
  frontAlt: string;
  back: string;
}

export function getH5PCardKey(content: H5PCardContent): string {
  const bytes = new TextEncoder().encode(JSON.stringify(content));
  let hash = 14695981039346656037n;
  for (const byte of bytes) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 1099511628211n);
  }
  return hash.toString(16).padStart(16, "0");
}
