import { CheckCircle2, XCircle } from "lucide-react";

export default function Notification({ type = "success", message }: { type?: "success" | "error"; message: string }) {
  const success = type === "success";
  return (
    <div role="status" className={`flex items-center gap-2 rounded-xl p-3 text-sm ${success ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
      {success ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
      <span>{message}</span>
    </div>
  );
}
