import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 0);
const server = createApp().listen(port, () => {
  console.error(`app-05-clean listening on ${server.address().port}`);
});
