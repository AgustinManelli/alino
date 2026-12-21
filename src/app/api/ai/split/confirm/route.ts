import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  checkAIFeatureAccess,
  getAuthenticatedUser,
} from "@/lib/ai/aiMiddleware";
import { TaskSplitService } from "@/lib/ai/services/taskSplitService";

export const maxDuration = 30;

const SplitConfirmTaskSchema = z.object({
  text: z.string().trim().min(1).max(500),
  type: z.enum(["note", "check"]).optional().default("check"),
  target_date: z.string().nullable().optional().default(null),
});

const SplitConfirmBodySchema = z.object({
  tasks: z.array(SplitConfirmTaskSchema).min(1).max(50),
  listId: z.string().min(1),
  taskRank: z.string().nullable().optional().default(null),
  prevTaskRank: z.string().nullable().optional().default(null),
});

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedUser();
  if (auth.errorResponse) return auth.errorResponse;
  const { user, supabase } = auth;

  const access = await checkAIFeatureAccess(supabase, user.id, "task_split");
  if (!access.allowed) {
    return access.errorResponse;
  }

  const rawBody = await req.json().catch(() => null);
  const parsed = SplitConfirmBodySchema.safeParse(rawBody);

  if (!parsed.success) {
    return NextResponse.json(
      { code: "INVALID_INPUT", error: "INVALID_INPUT" },
      { status: 400 },
    );
  }

  const { tasks, listId, taskRank, prevTaskRank } = parsed.data;

  try {
    const service = new TaskSplitService();
    const insertedTasks = await service.confirm(
      tasks,
      listId,
      taskRank,
      prevTaskRank,
      user,
      supabase,
    );

    return NextResponse.json({ tasks: insertedTasks });
  } catch (err: unknown) {
    console.error("[split/confirm] Error:", err);
    return NextResponse.json(
      { code: "TASK_SPLIT_CONFIRM_FAILED", error: "TASK_SPLIT_CONFIRM_FAILED" },
      { status: 500 },
    );
  }
}
