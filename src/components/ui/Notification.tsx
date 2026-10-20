import { CheckCircle2, XCircle } from "lucide-react";

export default function Notification({ type = "success", message }: { type?: "success" | "error"; message: string }) {
  const success = type === "success";
  return (
    <div role={success ? "status" : "alert"} className="flex items-center gap-2 rounded-xl bg-neutral-100 p-3 text-sm text-neutral-900">
      {success ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4 text-brand-red" />}
      <span>{message}</span>
    </div>
  );
}
