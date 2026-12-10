import imageCompression from "browser-image-compression";
import { supabase } from "@/lib/supabase";

export async function uploadProductImage(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw new Error("Pilih gambar JPEG, PNG, atau WebP maksimal 10 MB.");
  const webpFile = await imageCompression(file, {
    maxSizeMB: 0.5,
    fileType: "image/webp",
    useWebWorker: true,
  });

  const filename = `products/${crypto.randomUUID()}.webp`;

  const { error } = await supabase.storage
    .from("product-images")
    .upload(filename, webpFile, {
      contentType: "image/webp",
    });

  if (error) throw new Error(error.message);

  return supabase.storage.from("product-images").getPublicUrl(filename).data
    .publicUrl;
}
