import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { uploadFile } from "@/lib/upload";

// GET all tasks for logged-in user
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const tasks = await prisma.task.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(tasks);
}

// POST new task with optional file
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const title = formData.get("title") as string;
  const description = formData.get("description") as string | null;
  const file = formData.get("file") as File | null;

  let fileUrl: string | null = null;
  if (file) {
    try {
      fileUrl = await uploadFile(file);
    } catch (error) {
      return NextResponse.json({ error: "File upload failed" }, { status: 500 });
    }
  }

  const task = await prisma.task.create({
    data: {
      title,
      description,
      fileUrl,
      userId: session.user.id,
    },
  });
  return NextResponse.json(task, { status: 201 });
}