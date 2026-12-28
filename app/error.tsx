"use client";

import { Trouble } from "@/components/ui/Trouble";

export default function ErrorScreen({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return <Trouble retry={retry} />;
}
