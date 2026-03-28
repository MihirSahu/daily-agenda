import { httpRouter } from "convex/server";
import { ingestAppleHealth } from "./sleep";

const http = httpRouter();

http.route({
  path: "/sleep/apple-health",
  method: "POST",
  handler: ingestAppleHealth,
});

export default http;
