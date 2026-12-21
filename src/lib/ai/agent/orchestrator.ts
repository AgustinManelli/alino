import {
  GoogleGenAI,
  type Content,
  type FunctionDeclaration,
  type Part,
  type Schema,
} from "@google/genai";
import OpenAI from "openai";
import { v4 as uuidv4 } from "uuid";
import { deductAICredits } from "../credits";
import { buildConfirmationDescription } from "./prompt/confirmationText";
import { buildReactSystemPrompt } from "./prompt/reactPromptBuilder";
import { extractConversationTitle } from "./prompt/titleExtractor";
import {
  buildConversationWindow,
  compactToolObservation,
} from "./memory/conversationMemory";
import { routeAgentTools } from "./router/toolRouter";
import { zodToJsonSchema } from "./schemaConverters";
import { getToolByName } from "./tools";
import type {
  AgentChatMessage,
  AgentExecutionResult,
  AgentToolContext,
  AgentToolDefinition,
  UserProfileContext,
} from "./types";

const DEFAULT_MAX_REACT_STEPS = 8;

interface TokenUsageAccumulator {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

interface ExecutedToolEntry {
  toolName: string;
  params: Record<string, unknown>;
  result: unknown;
}

interface RunProviderParams {
  messages: AgentChatMessage[];
  context: AgentToolContext;
  userTimezone?: string;
  conversationId: string;
  systemInstruction: string;
  tools: AgentToolDefinition[];
  tokenUsageAccumulator: TokenUsageAccumulator;
  executedToolsLog: ExecutedToolEntry[];
  onMutation: () => void;
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function isMutatingTool(toolName: string): boolean {
  return !toolName.startsWith("get_") && !toolName.startsWith("search_");
}

function normalizeObjectArgs(raw: unknown): Record<string, unknown> {
  if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return {};
}

function collectKnownIdsFromTools(
  executedToolsLog: ExecutedToolEntry[],
  messages: AgentChatMessage[],
): Set<string> {
  const knownIds = new Set<string>();
  const uuidRegex =
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

  const addFromText = (raw: string) => {
    const matches = raw.match(uuidRegex);
    if (!matches) return;
    for (const id of matches) {
      knownIds.add(id.toLowerCase());
    }
  };

  for (const entry of executedToolsLog) {
    try {
      addFromText(JSON.stringify(entry.result ?? ""));
    } catch {
      void 0;
    }
  }

  for (const msg of messages.slice(-6)) {
    if (!Array.isArray(msg.tool_calls)) continue;
    try {
      addFromText(JSON.stringify(msg.tool_calls));
    } catch {
      void 0;
    }
  }

  return knownIds;
}

function findUnverifiedItemIds(
  text: string,
  executedToolsLog: ExecutedToolEntry[],
  messages: AgentChatMessage[],
): string[] {
  const blockRegex = /```items\s*([\s\S]*?)```/gi;
  const blocks = Array.from(text.matchAll(blockRegex));
  if (blocks.length === 0) return [];

  const knownIds = collectKnownIdsFromTools(executedToolsLog, messages);
  const unverified: string[] = [];

  for (const match of blocks) {
    const rawJson = match[1]?.trim();
    if (!rawJson) continue;
    try {
      const parsed = JSON.parse(rawJson) as unknown;
      if (!Array.isArray(parsed)) continue;
      for (const entry of parsed) {
        if (typeof entry !== "object" || entry === null) continue;
        const obj = entry as Record<string, unknown>;
        const id = typeof obj.id === "string" ? obj.id.trim().toLowerCase() : "";
        const listId =
          typeof obj.list_id === "string"
            ? obj.list_id.trim().toLowerCase()
            : typeof obj.listId === "string"
              ? obj.listId.trim().toLowerCase()
              : "";
        if (id && !knownIds.has(id)) unverified.push(id);
        if (listId && !knownIds.has(listId)) unverified.push(listId);
      }
    } catch {
      continue;
    }
  }

  return unverified;
}

const HALLUCINATION_RETRY_PROMPT =
  "SYSTEM CHECK FAILED: Your previous draft contained ```items``` IDs that were not returned by any real tool call. Do NOT invent IDs or titles. Call the appropriate read tool (e.g. search_tasks, get_lists, get_folders) right now to fetch real data from the database, then answer using only verbatim IDs from the tool output.";

export class AIAgentOrchestrator {
  private geminiClient: GoogleGenAI | null = null;
  private deepseekClient: OpenAI | null = null;

  constructor() {
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      this.geminiClient = new GoogleGenAI({ apiKey: geminiKey });
    }

    const deepseekKey = process.env.DEEPSEEK_API_KEY;
    if (deepseekKey) {
      this.deepseekClient = new OpenAI({
        apiKey: deepseekKey,
        baseURL: "https://api.deepseek.com/v1",
      });
    }
  }

  async run(options: {
    messages: AgentChatMessage[];
    context: AgentToolContext;
    userProfile?: UserProfileContext;
    userTimezone?: string;
    conversationId: string;
    confirmedAction?: { toolName: string; params: Record<string, unknown> };
  }): Promise<AgentExecutionResult> {
    const {
      messages,
      context,
      userProfile,
      userTimezone,
      conversationId,
      confirmedAction,
    } = options;

    if (userProfile && !context.userProfile) {
      context.userProfile = userProfile;
    }

    if (confirmedAction) {
      const tool = getToolByName(confirmedAction.toolName);
      if (tool) {
        const parsedArgs = tool.parameters.safeParse(confirmedAction.params);
        if (!parsedArgs.success) {
          return {
            message: parsedArgs.error.issues[0]?.message || "INVALID_TOOL_ARGS",
            toolCallsExecuted: [],
            creditsUsed: 0,
            conversationId,
          };
        }
        const result = await tool.execute(
          parsedArgs.data as Record<string, unknown>,
          context,
        );
        const message =
          typeof result === "object" &&
          result !== null &&
          "message" in result &&
          typeof result.message === "string"
            ? result.message
            : `Completed action: ${tool.name}.`;

        return {
          message,
          toolCallsExecuted: [
            {
              toolName: tool.name,
              params: parsedArgs.data as Record<string, unknown>,
              result,
            },
          ],
          creditsUsed: 1,
          conversationId,
        };
      }
    }

    const { tools, domains } = routeAgentTools(messages);
    const isFirstMessage =
      messages.filter((m) => m.role === "assistant").length === 0;

    const systemInstruction = buildReactSystemPrompt({
      user: context.user,
      userProfile: context.userProfile,
      userTimezone,
      activeDomains: domains,
      isFirstMessage,
      conversationId,
    });

    const tokenUsageAccumulator: TokenUsageAccumulator = {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
    };
    const executedToolsLog: ExecutedToolEntry[] = [];
    let didMutate = false;
    let executionResult: AgentExecutionResult | null = null;

    const baseParams: RunProviderParams = {
      messages,
      context,
      userTimezone,
      conversationId,
      systemInstruction,
      tools,
      tokenUsageAccumulator,
      executedToolsLog,
      onMutation: () => {
        didMutate = true;
      },
    };

    if (this.deepseekClient) {
      try {
        executionResult = await this.runWithDeepSeek(baseParams);
      } catch (deepseekError: unknown) {
        console.warn(
          "[AIAgentOrchestrator] DeepSeek failed:",
          getErrorMessage(deepseekError, "Unknown DeepSeek error"),
        );
        if (didMutate) {
          throw deepseekError;
        }
      }
    }

    if (!executionResult && this.geminiClient) {
      try {
        executionResult = await this.runWithGemini(baseParams);
      } catch (geminiError: unknown) {
        console.error(
          "[AIAgentOrchestrator] Gemini fallback failed:",
          getErrorMessage(geminiError, "Unknown Gemini error"),
        );
      }
    }

    if (!executionResult) {
      throw new Error("NO_AI_PROVIDER_AVAILABLE");
    }

    const { cleanText, title } = extractConversationTitle(
      executionResult.message,
    );
    executionResult.message = cleanText;
    if (title) {
      executionResult.conversationTitle = title;
    }

    return executionResult;
  }

  private async runWithGemini(
    params: RunProviderParams,
  ): Promise<AgentExecutionResult> {
    if (!this.geminiClient) {
      throw new Error("Gemini client not initialized");
    }

    const {
      messages,
      context,
      conversationId,
      systemInstruction,
      tools,
      tokenUsageAccumulator,
      executedToolsLog,
      onMutation,
    } = params;

    const geminiToolDeclarations: FunctionDeclaration[] = tools.map((t) => ({
      name: t.name,
      description: t.description,
      parameters: zodToJsonSchema(t.parameters, "gemini") as unknown as Schema,
    }));

    const contents: Content[] = buildConversationWindow(messages).map(
      (msg) => ({
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: msg.content }],
      }),
    );

    let remainingSteps = DEFAULT_MAX_REACT_STEPS;
    let finalAssistantText = "";
    let didRetryVerification = false;

    while (remainingSteps > 0) {
      remainingSteps -= 1;

      const response = await this.geminiClient.models.generateContent({
        model: "gemini-2.5-flash",
        contents,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: geminiToolDeclarations }],
          temperature: 0.2,
        },
      });

      if (response.usageMetadata) {
        tokenUsageAccumulator.promptTokens +=
          response.usageMetadata.promptTokenCount ?? 0;
        tokenUsageAccumulator.completionTokens +=
          response.usageMetadata.candidatesTokenCount ?? 0;
        tokenUsageAccumulator.totalTokens +=
          response.usageMetadata.totalTokenCount ?? 0;
      }

      const functionCalls = response.functionCalls;
      if (!functionCalls || functionCalls.length === 0) {
        const candidateText = response.text || "";
        const unverifiedIds = findUnverifiedItemIds(
          candidateText,
          executedToolsLog,
          messages,
        );
        if (
          unverifiedIds.length > 0 &&
          !didRetryVerification &&
          remainingSteps > 0
        ) {
          didRetryVerification = true;
          contents.push({ role: "model", parts: [{ text: candidateText }] });
          contents.push({
            role: "user",
            parts: [{ text: HALLUCINATION_RETRY_PROMPT }],
          });
          continue;
        }
        finalAssistantText = candidateText;
        break;
      }

      const modelParts: Part[] = [];
      const userResponseParts: Part[] = [];

      for (const call of functionCalls) {
        const toolName = call.name || "";
        if (!toolName) continue;

        const rawArgs = normalizeObjectArgs(call.args);
        modelParts.push({ functionCall: { name: toolName, args: rawArgs } });

        const tool = getToolByName(toolName);
        if (!tool) {
          userResponseParts.push({
            functionResponse: {
              name: toolName,
              response: { error: `Tool "${toolName}" not found.` },
            },
          });
          continue;
        }

        const parsedArgs = tool.parameters.safeParse(rawArgs);
        if (!parsedArgs.success) {
          userResponseParts.push({
            functionResponse: {
              name: toolName,
              response: {
                error: "INVALID_ARGUMENTS",
                issues: parsedArgs.error.issues.map((i) => i.message),
              },
            },
          });
          continue;
        }

        const validatedArgs = parsedArgs.data as Record<string, unknown>;

        if (tool.isDestructive) {
          return {
            message: "Para tu seguridad, esta acción requiere confirmación:",
            toolCallsExecuted: executedToolsLog,
            requiresConfirmation: {
              id: uuidv4(),
              toolName: tool.name,
              params: validatedArgs,
              description: buildConfirmationDescription(
                tool.name,
                validatedArgs,
              ),
            },
            creditsUsed: 1,
            conversationId,
          };
        }

        try {
          if (isMutatingTool(tool.name)) onMutation();
          const toolResult = await tool.execute(validatedArgs, context);
          executedToolsLog.push({
            toolName,
            params: validatedArgs,
            result: toolResult,
          });
          userResponseParts.push({
            functionResponse: {
              name: toolName,
              response: compactToolObservation(toolResult) as Record<
                string,
                unknown
              >,
            },
          });
        } catch (err: unknown) {
          const errorMsg = getErrorMessage(err, "Tool execution failed");
          executedToolsLog.push({
            toolName,
            params: validatedArgs,
            result: { error: errorMsg },
          });
          userResponseParts.push({
            functionResponse: {
              name: toolName,
              response: { error: errorMsg },
            },
          });
        }
      }

      contents.push({ role: "model", parts: modelParts });
      contents.push({ role: "user", parts: userResponseParts });
    }

    if (!finalAssistantText) {
      try {
        const finalResp = await this.geminiClient.models.generateContent({
          model: "gemini-2.5-flash",
          contents,
          config: {
            systemInstruction,
            temperature: 0.3,
          },
        });
        if (finalResp.usageMetadata) {
          tokenUsageAccumulator.promptTokens +=
            finalResp.usageMetadata.promptTokenCount ?? 0;
          tokenUsageAccumulator.completionTokens +=
            finalResp.usageMetadata.candidatesTokenCount ?? 0;
          tokenUsageAccumulator.totalTokens +=
            finalResp.usageMetadata.totalTokenCount ?? 0;
        }
        finalAssistantText = finalResp.text || "";
      } catch (err: unknown) {
        console.warn(
          "[AIAgentOrchestrator] Gemini final synthesis failed:",
          getErrorMessage(err, "Unknown error"),
        );
      }
    }

    const deduction = await deductAICredits(
      context.supabase,
      tokenUsageAccumulator,
      1,
    );

    return {
      message: finalAssistantText || "He procesado tu solicitud.",
      toolCallsExecuted: executedToolsLog,
      creditsUsed: deduction.creditCost,
      remainingCredits: deduction.remainingCredits,
      conversationId,
    };
  }

  private async runWithDeepSeek(
    params: RunProviderParams,
  ): Promise<AgentExecutionResult> {
    if (!this.deepseekClient) {
      throw new Error("DeepSeek client not initialized");
    }

    const {
      messages,
      context,
      conversationId,
      systemInstruction,
      tools,
      tokenUsageAccumulator,
      executedToolsLog,
      onMutation,
    } = params;

    const openAITools: OpenAI.Chat.Completions.ChatCompletionTool[] = tools.map(
      (t) => ({
        type: "function",
        function: {
          name: t.name,
          description: t.description,
          parameters: zodToJsonSchema(
            t.parameters,
            "openai",
          ) as unknown as Record<string, unknown>,
        },
      }),
    );

    const openAIMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] =
      [
        { role: "system", content: systemInstruction },
        ...buildConversationWindow(messages).map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
      ];

    let remainingSteps = DEFAULT_MAX_REACT_STEPS;
    let finalAssistantText = "";
    let didRetryDeepSeekVerification = false;

    while (remainingSteps > 0) {
      remainingSteps -= 1;

      const completion = await this.deepseekClient.chat.completions.create({
        model: "deepseek-chat",
        messages: openAIMessages,
        tools: openAITools,
        temperature: 0.2,
      });

      if (completion.usage) {
        tokenUsageAccumulator.promptTokens +=
          completion.usage.prompt_tokens ?? 0;
        tokenUsageAccumulator.completionTokens +=
          completion.usage.completion_tokens ?? 0;
        tokenUsageAccumulator.totalTokens += completion.usage.total_tokens ?? 0;
      }

      const choice = completion.choices[0];
      if (!choice) break;

      const assistantMsg = choice.message;
      if (!assistantMsg.tool_calls || assistantMsg.tool_calls.length === 0) {
        const candidateText = assistantMsg.content || "";
        const unverifiedIds = findUnverifiedItemIds(
          candidateText,
          executedToolsLog,
          messages,
        );
        if (
          unverifiedIds.length > 0 &&
          !didRetryDeepSeekVerification &&
          remainingSteps > 0
        ) {
          didRetryDeepSeekVerification = true;
          openAIMessages.push({ role: "assistant", content: candidateText });
          openAIMessages.push({
            role: "system",
            content: HALLUCINATION_RETRY_PROMPT,
          });
          continue;
        }
        finalAssistantText = candidateText;
        break;
      }

      openAIMessages.push(assistantMsg);

      for (const call of assistantMsg.tool_calls) {
        if (!("function" in call) || !call.function) continue;
        const toolName = call.function.name;
        let rawArgs: Record<string, unknown> = {};
        try {
          rawArgs = normalizeObjectArgs(JSON.parse(call.function.arguments));
        } catch {
          rawArgs = {};
        }

        const tool = getToolByName(toolName);
        if (!tool) {
          openAIMessages.push({
            role: "tool",
            tool_call_id: call.id,
            content: JSON.stringify({ error: `Tool "${toolName}" not found.` }),
          });
          continue;
        }

        const parsedArgs = tool.parameters.safeParse(rawArgs);
        if (!parsedArgs.success) {
          openAIMessages.push({
            role: "tool",
            tool_call_id: call.id,
            content: JSON.stringify({
              error: "INVALID_ARGUMENTS",
              issues: parsedArgs.error.issues.map((i) => i.message),
            }),
          });
          continue;
        }

        const validatedArgs = parsedArgs.data as Record<string, unknown>;

        if (tool.isDestructive) {
          return {
            message: "Para tu seguridad, esta acción requiere confirmación:",
            toolCallsExecuted: executedToolsLog,
            requiresConfirmation: {
              id: uuidv4(),
              toolName: tool.name,
              params: validatedArgs,
              description: buildConfirmationDescription(
                tool.name,
                validatedArgs,
              ),
            },
            creditsUsed: 1,
            conversationId,
          };
        }

        try {
          if (isMutatingTool(tool.name)) onMutation();
          const result = await tool.execute(validatedArgs, context);
          executedToolsLog.push({
            toolName,
            params: validatedArgs,
            result,
          });
          openAIMessages.push({
            role: "tool",
            tool_call_id: call.id,
            content: JSON.stringify(compactToolObservation(result)),
          });
        } catch (err: unknown) {
          const errorMsg = getErrorMessage(err, "Tool execution failed");
          executedToolsLog.push({
            toolName,
            params: validatedArgs,
            result: { error: errorMsg },
          });
          openAIMessages.push({
            role: "tool",
            tool_call_id: call.id,
            content: JSON.stringify({ error: errorMsg }),
          });
        }
      }
    }

    if (!finalAssistantText) {
      try {
        const finalCompletion =
          await this.deepseekClient.chat.completions.create({
            model: "deepseek-chat",
            messages: openAIMessages,
            temperature: 0.3,
          });
        if (finalCompletion.usage) {
          tokenUsageAccumulator.promptTokens +=
            finalCompletion.usage.prompt_tokens ?? 0;
          tokenUsageAccumulator.completionTokens +=
            finalCompletion.usage.completion_tokens ?? 0;
          tokenUsageAccumulator.totalTokens +=
            finalCompletion.usage.total_tokens ?? 0;
        }
        finalAssistantText = finalCompletion.choices[0]?.message?.content || "";
      } catch (err: unknown) {
        console.warn(
          "[AIAgentOrchestrator] DeepSeek final synthesis failed:",
          getErrorMessage(err, "Unknown error"),
        );
      }
    }

    const deduction = await deductAICredits(
      context.supabase,
      tokenUsageAccumulator,
      1,
    );

    return {
      message: finalAssistantText || "He procesado tu solicitud.",
      toolCallsExecuted: executedToolsLog,
      creditsUsed: deduction.creditCost,
      remainingCredits: deduction.remainingCredits,
      conversationId,
    };
  }
}

let orchestratorInstance: AIAgentOrchestrator | null = null;
export function getAIAgentOrchestrator(): AIAgentOrchestrator {
  if (!orchestratorInstance) {
    orchestratorInstance = new AIAgentOrchestrator();
  }
  return orchestratorInstance;
}
