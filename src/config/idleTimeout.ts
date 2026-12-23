import type { NitroAppPlugin } from 'nitro/types';

/** Bun drops a connection after about 10 silent seconds, also while its request is still being handled. */
const idleTimeout: NitroAppPlugin = (nitro) => {
  nitro.hooks.hook('request', ({ req }) => {
    req.runtime?.bun?.server.timeout(req, 120);
  });
};

export default idleTimeout;
