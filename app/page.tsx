import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_GIRO, giroPorId } from "@/lib/giros";

export default async function Home() {
  const giro = giroPorId((await cookies()).get(COOKIE_GIRO)?.value);
  redirect(giro.id === "category" ? "/mercado" : "/executive");
}
