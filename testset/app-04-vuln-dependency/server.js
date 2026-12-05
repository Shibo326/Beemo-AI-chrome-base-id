import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 0);
const server = createApp().listen(port, () => {
  console.error(`app-04-vuln-dependency listening on ${server.address().port}`);
});
