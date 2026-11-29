import Image from "next/image";
import logo from "@/public/logo.jpeg";

export default function Logo({ size = 48, priority = false }) {
  return (
    <Image
      src={logo}
      alt="Hollywood Star Nursery & Pre-School badge"
      width={size}
      height={Math.round(size * 1.08)}
      priority={priority}
      quality={90}
      className="logo-img"
    />
  );
}
