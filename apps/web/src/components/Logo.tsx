import { HardHat } from "lucide-react";
import styles from "./Logo.module.css";

export function Logo() {
  return (
    <span className={styles.logo}>
      <HardHat size={28} aria-hidden />
      FieldOps
    </span>
  );
}
