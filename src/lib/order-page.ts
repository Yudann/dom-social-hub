import "server-only";
import { notFound } from "next/navigation";
import { OrderNotFoundError } from "@/lib/order-access";
import { getOrderById } from "@/lib/order-server";

export async function getOrderForPage(id: string) {
  try {
    return await getOrderById(id);
  } catch (error) {
    if (error instanceof OrderNotFoundError) notFound();
    throw error;
  }
}
