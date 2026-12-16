// The path a request asks for, decoded, as serve.ts looks it up.

/**
 * The decoded path of a request URL, or undefined when it cannot be read: a
 * malformed percent-escape (`/%`, `/%E0%A4%A`) makes decodeURIComponent throw
 * a URIError, and an absolute-form target with a bad host makes URL throw a
 * TypeError. Thrown in the request listener, either would end the process.
 */
export function requestPath(url: string | undefined): string | undefined {
  try {
    return decodeURIComponent(new URL(url ?? '/', 'http://x').pathname);
  } catch (e) {
    if (e instanceof URIError || e instanceof TypeError) return undefined;
    throw e;
  }
}
