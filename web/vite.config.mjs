import config from "./vercel.json" with { type: "json" };
export default {
  publicDir: "generated",
  plugins: [
    {
      name: "preview-headers",
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          for (const rule of config.headers)
            if (rule.source === "/(.*)" || rule.source === req.url) {
              for (const h of rule.headers) res.setHeader(h.key, h.value);
            }
          next();
        });
      },
    },
  ],
};
