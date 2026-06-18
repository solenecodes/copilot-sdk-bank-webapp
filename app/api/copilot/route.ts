import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { runPulseCopilotSkill } from "@/lib/copilot";
import { prisma } from "@/lib/prisma";
import { copilotRequestSchema } from "@/lib/schemas";

type StoredCopilotOutput = {
  title: string;
  prompt: string;
  category: string | null;
  imageCount: number;
  status: "in_progress" | "applied" | "failed";
  version: number;
  events: string[];
  result: {
    mode: "sdk" | "fallback";
    title: string;
    recommendation: string;
    items: string[];
    fallbackReason?: string;
  };
};

function parseOutput(output: string): StoredCopilotOutput | null {
  try {
    return JSON.parse(output) as StoredCopilotOutput;
  } catch {
    return null;
  }
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ actions: [] });
  }

  const actions = await prisma.copilotAction.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({
    actions: actions.map((action) => {
      const output = parseOutput(action.output);
      return {
        id: action.id,
        intent: action.intent,
        createdAt: action.createdAt.toISOString(),
        title: output?.title ?? "Copilot result",
        prompt: output?.prompt ?? "",
        category: output?.category ?? null,
        imageCount: output?.imageCount ?? 0,
        status: output?.status ?? "applied",
        version: output?.version ?? 1,
        events: output?.events ?? [],
        result: output?.result ?? {
          mode: "fallback",
          title: "Copilot result",
          recommendation: action.output,
          items: []
        }
      };
    })
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const payload = await request.json().catch(() => null);
  const parsed = copilotRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid Copilot request." }, { status: 400 });
  }

  const result = await runPulseCopilotSkill(parsed.data);
  const output: StoredCopilotOutput = {
    title: parsed.data.prompt?.slice(0, 58) || "Copilot request",
    prompt: parsed.data.prompt ?? "",
    category: parsed.data.category ?? null,
    imageCount: parsed.data.images?.length ?? 0,
    status: "applied",
    version: 1,
    events: [],
    result
  };

  if (parsed.data.actionId) {
    const existing = await prisma.copilotAction.findFirst({
      where: { id: parsed.data.actionId, userId: user.id }
    });

    if (existing) {
      const previous = parseOutput(existing.output);
      const nextOutput: StoredCopilotOutput = {
        ...output,
        title: previous?.title ?? output.title,
        prompt: previous?.prompt ?? output.prompt,
        version: (previous?.version ?? 1) + 1,
        events: [...(previous?.events ?? []), parsed.data.prompt ?? ""].filter(Boolean).slice(-4)
      };

      await prisma.copilotAction.update({
        where: { id: existing.id },
        data: {
          intent: parsed.data.intent,
          output: JSON.stringify(nextOutput)
        }
      });

      return NextResponse.json(result);
    }
  }

  await prisma.copilotAction.create({
    data: {
      userId: user.id,
      intent: parsed.data.intent,
      output: JSON.stringify(output)
    }
  });

  return NextResponse.json(result);
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing action id." }, { status: 400 });
  }

  await prisma.copilotAction.deleteMany({
    where: { id, userId: user.id }
  });

  return NextResponse.json({ ok: true });
}
