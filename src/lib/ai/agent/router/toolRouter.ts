import type { AgentChatMessage, AgentToolDefinition } from "../types";
import { ALL_AGENT_TOOLS } from "../tools";

export type ToolDomain =
  | "tasks"
  | "lists"
  | "folders"
  | "workspace"
  | "stats"
  | "gamification";

const TOOL_DOMAIN_MAP: Record<string, ToolDomain> = {
  search_tasks: "tasks",
  create_task: "tasks",
  update_task: "tasks",
  move_task: "tasks",
  toggle_task_status: "tasks",
  batch_toggle_tasks: "tasks",
  complete_all_tasks_in_list: "tasks",
  delete_task: "tasks",
  clear_completed_tasks: "tasks",
  delete_all_tasks: "tasks",
  get_lists: "lists",
  create_list: "lists",
  update_list: "lists",
  move_list_to_folder: "lists",
  delete_list: "lists",
  delete_all_lists: "lists",
  get_folders: "folders",
  create_folder: "folders",
  update_folder: "folders",
  move_folder_lists_to_root: "folders",
  delete_folder: "folders",
  create_workspace_hierarchy: "workspace",
  delete_workspace_data: "workspace",
  get_productivity_summary: "stats",
  get_productivity_stats: "stats",
  get_user_account_overview: "gamification",
  get_achievements_and_rewards: "gamification",
  get_streak_status: "gamification",
  get_recent_notifications: "gamification",
  get_shop_balance_and_packs: "gamification",
};

const CORE_READ_TOOLS = new Set<string>(["get_lists", "get_productivity_summary"]);

const DOMAIN_PATTERNS: Array<{ domain: ToolDomain; pattern: RegExp }> = [
  {
    domain: "workspace",
    pattern:
      /\b(espacio|workspace|trimestre|estructura|organiza(r|me)|wipe|elimina(r)? todo|borra(r)? todo|limpia(r)? todo|delete all|clear everything|planifica(r)? todo)\b/i,
  },
  {
    domain: "folders",
    pattern:
      /\b(carpeta|carpetas|folder|folders|raiz|root|saca(r)? de la carpeta|desvincul)\b/i,
  },
  {
    domain: "lists",
    pattern:
      /\b(lista|listas|list|lists|categoria|category|mueve la lista|mover lista|move list)\b/i,
  },
  {
    domain: "tasks",
    pattern:
      /\b(tarea|tareas|task|tasks|nota|notas|note|pendiente|pendientes|vencid|overdue|hoy|manana|mañana|tomorrow|today|viernes|lunes|martes|miercoles|miércoles|jueves|sabado|sábado|domingo|reprograma|pospon|reschedule|agrega|agregar|crea|crear|add|create|completa|completar|termina|check|done|borra|borrar|elimina|eliminar|delete|remove|edita|editar|update|mueve|mover|move|busca|buscar|search|find|limpia|clear)\b/i,
  },
  {
    domain: "stats",
    pattern:
      /\b(estadistica|estadísticas|stats|resumen|summary|progreso|progress|productiv|rendimiento|metrics|metricas|métricas|semana|week|mes|month|cuantas|cuántas|how many)\b/i,
  },
  {
    domain: "gamification",
    pattern:
      /\b(moneda|monedas|coin|coins|xp|nivel|level|logro|logros|achievement|achievements|racha|streak|protector|recompensa|recompensas|reward|rewards|tienda|shop|cosmetic|cosmetico|cosmético|plan|tier|suscripcion|suscripción|subscription|membresia|membresía|credito|crédito|credit|credits|perfil|profile|notificacion|notificación|notificaciones|notification|notifications|paquete|pack)\b/i,
  },
];

function extractRecentToolDomains(messages: AgentChatMessage[]): ToolDomain[] {
  const recentDomains = new Set<ToolDomain>();
  const tail = messages.slice(-4);

  for (const msg of tail) {
    if (!Array.isArray(msg.tool_calls)) continue;
    for (const call of msg.tool_calls) {
      if (typeof call !== "object" || call === null || !("toolName" in call)) {
        continue;
      }
      const toolName = (call as { toolName?: unknown }).toolName;
      if (typeof toolName === "string") {
        const domain = TOOL_DOMAIN_MAP[toolName];
        if (domain) recentDomains.add(domain);
      }
    }
  }

  return Array.from(recentDomains);
}

export interface RoutedToolsResult {
  tools: AgentToolDefinition[];
  domains: ToolDomain[];
}

export function routeAgentTools(messages: AgentChatMessage[]): RoutedToolsResult {
  const lastUserMessage = [...messages]
    .reverse()
    .find((m) => m.role === "user" && m.content.trim().length > 0);

  const text = lastUserMessage?.content ?? "";
  const matchedDomains = new Set<ToolDomain>();

  for (const { domain, pattern } of DOMAIN_PATTERNS) {
    if (pattern.test(text)) {
      matchedDomains.add(domain);
    }
  }

  if (matchedDomains.size === 0) {
    for (const prevDomain of extractRecentToolDomains(messages)) {
      matchedDomains.add(prevDomain);
    }
  }

  if (matchedDomains.has("workspace")) {
    matchedDomains.add("folders");
    matchedDomains.add("lists");
  }

  if (matchedDomains.size === 0) {
    return {
      tools: ALL_AGENT_TOOLS.filter((t) => CORE_READ_TOOLS.has(t.name)),
      domains: [],
    };
  }

  const selectedTools = ALL_AGENT_TOOLS.filter((tool) => {
    const domain = TOOL_DOMAIN_MAP[tool.name];
    if (domain && matchedDomains.has(domain)) return true;
    if (matchedDomains.has("tasks") && tool.name === "get_lists") return true;
    if (matchedDomains.has("stats") && tool.name === "search_tasks") return true;
    return false;
  });

  return {
    tools: selectedTools,
    domains: Array.from(matchedDomains),
  };
}
