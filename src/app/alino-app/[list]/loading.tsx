import { ManagerSkeleton } from "../components/Todo/Manager/ManagerSkeleton";
import styles from "../components/Todo/todo.module.css";

export default function Loading() {
  return (
    <div className={styles.todoContainerPage}>
      <ManagerSkeleton />
    </div>
  );
}
