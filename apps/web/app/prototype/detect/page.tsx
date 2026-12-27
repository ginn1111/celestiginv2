import { notFound } from "next/navigation";
import { Detection } from "./Detection";

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Detection />;
}
