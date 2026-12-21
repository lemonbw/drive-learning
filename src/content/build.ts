import type { Material, MaterialBlock, Question } from "@/entities/models";
import { CONTENT_CHECKED_AT, CONTENT_VERSION } from "@/shared/config/content";

interface BlockProps extends Omit<MaterialBlock, "id" | "kind"> {}

export function block(id: string, kind: MaterialBlock["kind"], props: BlockProps = {}): MaterialBlock {
  return { id, kind, ...props };
}

export function material(
  id: string,
  chapterId: string,
  title: string,
  blocks: MaterialBlock[],
): Material {
  return { id, chapterId, title, blocks };
}

type QuestionInput = Omit<Question, "id" | "status" | "version" | "sourceIds" | "lastVerifiedAt"> & {
  id: string;
  sourceIds: string[];
  status?: Question["status"];
  lastVerifiedAt?: string;
};

export function question(input: QuestionInput): Question {
  return {
    ...input,
    status: input.status ?? "verified",
    lastVerifiedAt: input.status === "verified" ? CONTENT_CHECKED_AT : input.lastVerifiedAt ?? CONTENT_CHECKED_AT,
    version: CONTENT_VERSION,
  };
}
