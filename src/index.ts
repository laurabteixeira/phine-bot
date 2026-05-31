import "dotenv/config";
import express from "express";
import twilioWebhook from "./routes/twilioWebhook";

const app = express();
const port = Number(process.env.PORT) || 3000;

// Required for correct https:// URL when behind ngrok or another reverse proxy
app.set("trust proxy", true);

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/webhook/twilio", twilioWebhook);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Unhandled error:", err);
  res.status(500).send("Internal Server Error");
});

app.listen(port, () => {
  console.log(`🐻 Server listening on http://localhost:${port} 🐻`);
});
