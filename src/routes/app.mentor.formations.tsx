import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/app/mentor/formations")({
  beforeLoad: () => {
    throw redirect({ to: "/app/mentor/contenus" });
  },
});
