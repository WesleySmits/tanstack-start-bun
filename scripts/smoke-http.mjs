import { connect, createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

export async function rendersHome(url) {
  try {
    const assetUrl = await homeAsset(url);

    return assetUrl ? await servesJavaScript(assetUrl) : false;
  } catch {
    return false;
  }
}

export async function availablePort() {
  const listener = createServer();
  await new Promise((resolve, handleError) => {
    listener.once('error', handleError);
    listener.listen(0, '127.0.0.1', resolve);
  });

  const address = listener.address();
  await new Promise((resolve) => listener.close(resolve));
  if (!address || typeof address === 'string') {
    throw new Error('Could not reserve a local port.');
  }

  return address.port;
}

export async function keepsSilentConnection(url) {
  const { hostname, port } = new URL(url);
  const socket = connect(Number(port), hostname);
  const closed = new Promise((resolve) => {
    const handleClosed = () => resolve(false);
    socket.once('close', handleClosed);
    socket.once('error', handleClosed);
  });
  socket.resume();
  socket.write(`GET / HTTP/1.1\r\nHost: ${hostname}\r\n\r\n`);
  const open = await Promise.race([closed, delay(14_000, true)]);
  socket.destroy();

  return open;
}

function javaScriptAsset(html, url) {
  const references = html.matchAll(/(?:src|href)=["']([^"']+\.js(?:\?[^"']*)?)["']/g);
  for (const [, reference] of references) {
    const assetUrl = new URL(reference, url);
    if (assetUrl.origin === new URL(url).origin) {
      return assetUrl;
    }
  }

  return undefined;
}

async function servesJavaScript(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(1_000) });
  const isJavaScript = /^(?:application|text)\/javascript(?:;|$)/i.test(response.headers.get('content-type') ?? '');

  return response.ok && isJavaScript && (await response.text()).trim().length > 0;
}

async function homeAsset(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(1_000) });
  const html = await response.text();
  if (!response.ok || !html.includes('<html') || !html.includes('</html>')) {
    return undefined;
  }

  return javaScriptAsset(html, response.url);
}
