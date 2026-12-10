import { supabase } from "@/lib/supabase";
import { PaymentMethod } from "@/types/order";

export type ConfigurablePaymentMethod = Extract<
  PaymentMethod,
  "cash" | "transfer" | "qris" | "midtrans"
>;

export type PaymentMethodSetting = {
  code: ConfigurablePaymentMethod;
  label: string;
  enabled: boolean;
  customer_enabled: boolean;
  instructions: string;
  bank_name: string;
  account_name: string;
  account_number: string;
  sort_order: number;
};

const DEFAULT_SETTINGS: PaymentMethodSetting[] = [
  {
    code: "cash",
    label: "Tunai",
    enabled: true,
    customer_enabled: true,
    instructions: "Bayar langsung ke kasir.",
    bank_name: "",
    account_name: "",
    account_number: "",
    sort_order: 1,
  },
  {
    code: "transfer",
    label: "Transfer Bank",
    enabled: false,
    customer_enabled: false,
    instructions: "Transfer sesuai total pesanan ke rekening berikut.",
    bank_name: "",
    account_name: "",
    account_number: "",
    sort_order: 2,
  },
  {
    code: "qris",
    label: "QRIS",
    enabled: true,
    customer_enabled: false,
    instructions: "Scan kode QRIS untuk membayar.",
    bank_name: "",
    account_name: "",
    account_number: "",
    sort_order: 3,
  },
  {
    code: "midtrans",
    label: "Pembayaran Online (Midtrans)",
    enabled: false,
    customer_enabled: false,
    instructions: "Bayar aman melalui halaman pembayaran Midtrans.",
    bank_name: "",
    account_name: "",
    account_number: "",
    sort_order: 4,
  },
];

export async function getPaymentMethodSettings(): Promise<
  PaymentMethodSetting[]
> {
  let { data, error } = await supabase
    .from("payment_method_settings")
    .select(
      "code,label,enabled,customer_enabled,instructions,bank_name,account_name,account_number,sort_order",
    )
    .order("sort_order", { ascending: true });

  // Keep existing checkout available while the admin applies the new migration.
  if (error?.code === "42703" && error.message.includes("customer_enabled")) {
    const legacy = await supabase
      .from("payment_method_settings")
      .select(
        "code,label,enabled,instructions,bank_name,account_name,account_number,sort_order",
      )
      .order("sort_order", { ascending: true });
    data =
      legacy.data?.map((row) => ({
        ...row,
        customer_enabled:
          (row.code === "cash" || row.code === "midtrans") && row.enabled,
      })) ?? null;
    error = legacy.error;
  }

  if (error)
    throw new Error(
      `Pengaturan pembayaran belum tersedia. Jalankan SQL migration payment_method_settings terlebih dahulu. (${error.message})`,
    );

  const rows = (data ?? []) as Array<
    Omit<
      PaymentMethodSetting,
      "bank_name" | "account_name" | "account_number"
    > & {
      bank_name: string | null;
      account_name: string | null;
      account_number: string | null;
    }
  >;
  return DEFAULT_SETTINGS.map((defaults) => {
    const setting = rows.find((row) => row.code === defaults.code);
    return {
      ...defaults,
      ...setting,
      bank_name: setting?.bank_name ?? "",
      account_name: setting?.account_name ?? "",
      account_number: setting?.account_number ?? "",
    };
  });
}

export async function assertPaymentMethodEnabled(method: PaymentMethod) {
  if (method === "pending") return;
  const settings = await getPaymentMethodSettings();
  const methodCode = method === "bca_va" ? "transfer" : method;
  if (
    !settings.some(
      (setting) =>
        setting.code === (methodCode as ConfigurablePaymentMethod) &&
        setting.enabled,
    )
  ) {
    throw new Error(
      "Metode pembayaran ini sedang tidak tersedia. Pilih metode lain.",
    );
  }
}
