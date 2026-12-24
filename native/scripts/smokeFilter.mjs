// Which messages from the booted app count against OUR build, and which are somebody else's server having a bad minute.
// Used by smoke.mjs; tested in native/test/smokeFilter.test.ts.
//
// Rule: the loading of an outside address (a radio stream, an outside API) may fail without failing the boot test. Anything about
// our own files (app://), any uncaught error of our own code, and any block by our own content security policy still fails it.

/** True for a web address that is not part of the app: http(s), never app://, blob:, data: or a relative path. */
export function isOutside(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url) && !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])([:/]|$)/i.test(url);
}

/** A Log.entryAdded entry of level "error" ({ source, text, url }): is it only an outside host's fault? */
export function outsideLogEntry({ source, text = '', url } = {}) {
  // the server answered with an error, or could not be reached at all
  if (source === 'network') return isOutside(url);
  // an outside API that is down answers without CORS headers, and Chromium reports that too
  const cors = /^Access to (?:fetch|XMLHttpRequest) at '([^']+)' from origin '[^']*' has been blocked by CORS policy/.exec(text);
  return source === 'javascript' && !!cors && isOutside(cors[1]);
}

/**
 * A Runtime.exceptionThrown detail: was it thrown inside somebody else's script (an embedded player)? Only when the top of the
 * stack is an outside file. An error with no known file, or with one of ours on top, is ours.
 */
export function outsideException(details = {}) {
  return isOutside(details.stackTrace?.callFrames?.[0]?.url || details.url);
}
