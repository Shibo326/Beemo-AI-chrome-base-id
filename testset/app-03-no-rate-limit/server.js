import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 0);
const server = createApp().listen(port, () => {
  console.error(`app-03-no-rate-limit listening on ${server.address().port}`);
});
