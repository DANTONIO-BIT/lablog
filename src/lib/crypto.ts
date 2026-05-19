export const sha256 = async (str: string): Promise<string> => {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map(x => x.toString(16).padStart(2, '0')).join('');
  } catch {
    return 'unavailable';
  }
};
