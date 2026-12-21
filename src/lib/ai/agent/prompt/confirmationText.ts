export function buildConfirmationDescription(
  toolName: string,
  params: Record<string, unknown>,
): string {
  const targetName = (key: string, fallbackKey: string): string => {
    const primary = params[key];
    if (typeof primary === "string" && primary.trim()) return primary;
    const fallback = params[fallbackKey];
    if (typeof fallback === "string" && fallback.trim()) return fallback;
    return "seleccionado";
  };

  switch (toolName) {
    case "delete_workspace_data":
      return "¿Confirmas que deseas eliminar TODO (todas las carpetas, listas y tareas de tu cuenta)? Esta acción es permanente.";
    case "delete_all_lists":
      return "¿Confirmas que deseas eliminar TODAS tus listas y sus tareas? Esta acción no se puede deshacer.";
    case "delete_all_tasks":
      if (typeof params.list_name === "string" && params.list_name.trim()) {
        return `¿Confirmas que deseas eliminar TODAS las tareas de la lista "${params.list_name}"?`;
      }
      return "¿Confirmas que deseas eliminar TODAS las tareas de tu cuenta? Esta acción es permanente.";
    case "delete_task":
      return `¿Confirmas que deseas eliminar la tarea "${targetName("task_content", "task_id")}"?`;
    case "delete_list":
      return `¿Confirmas que deseas eliminar la lista "${targetName("list_name", "list_id")}" y todas sus tareas?`;
    case "delete_folder":
      if (params.delete_contents) {
        return `¿Confirmas que deseas eliminar la carpeta "${targetName("folder_name", "folder_id")}" y TODO su contenido?`;
      }
      return `¿Confirmas que deseas eliminar la carpeta "${targetName("folder_name", "folder_id")}"? (Sus listas se conservarán en la raíz).`;
    case "clear_completed_tasks":
      return "¿Confirmas que deseas eliminar todas las tareas completadas?";
    default:
      return `¿Confirmas que deseas ejecutar "${toolName}"? Esta acción no se puede deshacer.`;
  }
}
