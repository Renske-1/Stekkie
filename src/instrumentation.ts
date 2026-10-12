import type { Instrumentation } from "next";

export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { describeError, logError, shouldLogRequestError } = await import("./lib/errorLog");
  if (!shouldLogRequestError(err, context.routeType)) return;

  const { message, digest } = describeError(err);
  await logError({ source: "server", path: request.path.split("?")[0], message, digest });
};
