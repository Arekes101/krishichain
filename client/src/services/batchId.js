/** Finds the batch ID in what a QR code contains: a link that ends with it, or the ID itself. */
export const batchIdFrom = (text) => decodeURIComponent(text.trim().split(/[?#]/)[0].replace(/\/+$/, '').split('/').pop());
