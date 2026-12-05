import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 0);
const server = createApp().listen(port, () => {
  console.error(`app-02-no-auth listening on ${server.address().port}`);
});
