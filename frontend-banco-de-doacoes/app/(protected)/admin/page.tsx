import { redirect } from "next/navigation";

// /admin não tem tela própria: entra pelo dashboard (o layout continua exigindo administrador).
export default function AdminInicio() {
  redirect("/admin/dashboard");
}
