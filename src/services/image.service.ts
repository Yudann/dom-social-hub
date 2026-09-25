import imageCompression from "browser-image-compression";
import { supabase } from "@/lib/supabase";

export async function uploadProductImage(file: File) {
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

  return supabase.storage
    .from("product-images")
    .getPublicUrl(filename).data.publicUrl;
}
