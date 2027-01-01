import { HardHat } from "lucide-react";
import styles from "./Logo.module.css";

export function Logo() {
  return (
    <span className={styles.logo}>
      <span className={styles.mark}>
        <HardHat size={22} aria-hidden />
      </span>
      FieldOps
    </span>
  );
}
