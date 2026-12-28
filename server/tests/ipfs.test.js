const { afterEach, test } = require('node:test');
const { expect } = require('expect');
const http = require('http');
const { uploadToIPFS } = require('../services/ipfsService');

const realFetch = global.fetch;
afterEach(() => {
  global.fetch = realFetch;
  delete process.env.PINATA_API_KEY;
  delete process.env.PINATA_SECRET;
});

/** Sends the upload to a local server, so that the real request is checked. */
async function withPinata(status, run) {
  let received;
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      received = { headers: req.headers, body: Buffer.concat(chunks).toString('latin1') };
      res.writeHead(status, { 'Content-Type': 'application/json' }).end('{"IpfsHash":"Qm123"}');
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  global.fetch = (url, options) => realFetch(`http://127.0.0.1:${server.address().port}`, options);
  process.env.PINATA_API_KEY = 'key';
  process.env.PINATA_SECRET = 'secret';
  try {
    return { result: await run().catch((error) => error), received };
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

test('sends the image and returns its address', async () => {
  const { result, received } = await withPinata(200, () => uploadToIPFS(Buffer.from('pixels'), 'dir/tomato.png'));
  expect(result).toEqual({ ipfsHash: 'Qm123', url: 'https://gateway.pinata.cloud/ipfs/Qm123' });
  expect(received.headers).toMatchObject({ pinata_api_key: 'key', pinata_secret_api_key: 'secret' });
  expect(received.body).toContain('name="file"; filename="tomato.png"');
  expect(received.body).toContain('pixels');
});

test('fails when Pinata refuses the image', async () => {
  const { result } = await withPinata(401, () => uploadToIPFS(Buffer.from('x'), 'a.png'));
  expect(result.message).toContain('401');
});

test('says when uploads are not set up', async () => {
  await expect(uploadToIPFS(Buffer.from('x'), 'a.png')).rejects.toMatchObject({ status: 503 });
});
