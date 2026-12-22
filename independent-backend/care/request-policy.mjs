// Exact same-origin browser boundary; non-browser clients still need session authorization.
export function careRequestAllowed(method, headers, origin, json) {
  if (!['GET','POST'].includes(method) || headers['x-mano-care'] !== '1') return false;
  if (headers.origin !== undefined && headers.origin !== origin) return false;
  if (headers['sec-fetch-site'] !== undefined && headers['sec-fetch-site'] !== 'same-origin' && headers['sec-fetch-site'] !== 'none') return false;
  return method === 'GET' || (headers.origin === origin && json === true);
}
export function exactBodyFields(body, fields) {
  return body !== null && typeof body === 'object' && !Array.isArray(body) &&
    Object.keys(body).length === fields.length && fields.every(key => Object.hasOwn(body,key));
}
