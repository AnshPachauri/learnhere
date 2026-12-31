export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { checkEnvAtStartup } = await import("./server/check-env-at-startup");
    checkEnvAtStartup();
  }
}
