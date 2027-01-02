/**
 * OpenNext Cloudflare Workers configuration.
 *
 * Install `@opennextjs/cloudflare` and `wrangler` when ready to build/deploy
 * for Cloudflare Workers:
 *   npm install -D @opennextjs/cloudflare wrangler
 *   npx opennextjs-cloudflare build
 *   npx wrangler dev
 */
const openNextConfig = {
  default: {
    override: {
      wrapper: "cloudflare-node",
      converter: "edge",
      proxyExternalRequest: "fetch",
      incrementalCache: "dummy",
      tagCache: "dummy",
      queue: "dummy",
    },
  },
  edgeExternals: ["node:crypto"],
  middleware: {
    external: true,
    override: {
      wrapper: "cloudflare-edge",
      converter: "edge",
      proxyExternalRequest: "fetch",
      incrementalCache: "dummy",
      tagCache: "dummy",
      queue: "dummy",
    },
  },
};

export default openNextConfig;
