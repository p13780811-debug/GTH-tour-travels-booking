import styles from "./RegistryOnly.module.css";

export default function PropertyTemplate({children}:{children:React.ReactNode}){
  return <div className={styles.registry}>{children}</div>;
}
