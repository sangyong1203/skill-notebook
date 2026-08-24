import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { requireAuth } from "./auth.js";
import {
  database,
  getNextProcessSortOrder,
  getProcessById,
  mapProcess,
  type ProcessRow,
} from "./database.js";

const processFields = {
  title: z.string().trim().min(1, "제목을 입력해 주세요.").max(120),
  content: z.string().trim().min(1, "내용을 입력해 주세요.").max(500_000),
};
const createProcessSchema = z.object(processFields);
const updateProcessSchema = z
  .object({
    title: processFields.title.optional(),
    content: processFields.content.optional(),
    isFavorite: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0);
const idParamsSchema = z.object({ id: z.coerce.number().int().positive() });
const querySchema = z.object({ query: z.string().trim().max(200).optional() });
const reorderSchema = z.object({
  orderedIds: z.array(z.number().int().positive()).min(1).max(10_000),
});
const bulkDeleteSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1).max(10_000),
});

export function registerProcessRoutes(app: FastifyInstance): void {
  app.addHook("preHandler", async (request, reply) => {
    if (request.url.startsWith("/api/processes")) {
      await requireAuth(request, reply);
    }
  });

  app.get("/api/processes", async (request, reply) => {
    const parsedQuery = querySchema.safeParse(request.query);

    if (!parsedQuery.success) {
      return reply.code(400).send({ message: "검색어가 너무 깁니다." });
    }

    const query = parsedQuery.data.query;
    let rows: ProcessRow[];

    if (query) {
      const escapedQuery = query.replace(/[\\%_]/g, "\\$&");
      rows = database
        .prepare(
          `SELECT * FROM processes
           WHERE title LIKE ? ESCAPE '\\' OR content LIKE ? ESCAPE '\\'
           ORDER BY is_favorite DESC, sort_order ASC, id ASC`,
        )
        .all(`%${escapedQuery}%`, `%${escapedQuery}%`) as ProcessRow[];
    } else {
      rows = database
        .prepare(
          "SELECT * FROM processes ORDER BY is_favorite DESC, sort_order ASC, id ASC",
        )
        .all() as ProcessRow[];
    }

    return { processes: rows.map(mapProcess) };
  });

  app.post("/api/processes", async (request, reply) => {
    const result = createProcessSchema.safeParse(request.body);

    if (!result.success) {
      return reply.code(400).send({ message: result.error.issues[0]?.message });
    }

    const inserted = database
      .prepare(
        `INSERT INTO processes (title, content, is_favorite, sort_order)
         VALUES (?, ?, 0, ?)`,
      )
      .run(
        result.data.title,
        result.data.content,
        getNextProcessSortOrder(false),
      );
    const row = getProcessById(Number(inserted.lastInsertRowid));

    return reply.code(201).send({ process: mapProcess(row!) });
  });

  app.patch("/api/processes/:id", async (request, reply) => {
    const params = idParamsSchema.safeParse(request.params);
    const body = updateProcessSchema.safeParse(request.body);

    if (!params.success || !body.success) {
      return reply
        .code(400)
        .send({ message: body.error?.issues[0]?.message ?? "잘못된 요청입니다." });
    }

    const current = getProcessById(params.data.id);

    if (!current) {
      return reply.code(404).send({ message: "프로세스를 찾을 수 없습니다." });
    }

    const nextFavorite = body.data.isFavorite ?? current.is_favorite === 1;
    const favoriteChanged = nextFavorite !== (current.is_favorite === 1);
    const nextSortOrder = favoriteChanged
      ? getNextProcessSortOrder(nextFavorite)
      : current.sort_order;

    database
      .prepare(
        `UPDATE processes
         SET title = ?, content = ?, is_favorite = ?, sort_order = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
      )
      .run(
        body.data.title ?? current.title,
        body.data.content ?? current.content,
        nextFavorite ? 1 : 0,
        nextSortOrder,
        current.id,
      );

    return { process: mapProcess(getProcessById(current.id)!) };
  });

  app.delete("/api/processes/:id", async (request, reply) => {
    const params = idParamsSchema.safeParse(request.params);

    if (!params.success) {
      return reply.code(400).send({ message: "잘못된 프로세스 ID입니다." });
    }

    const deleted = database
      .prepare("DELETE FROM processes WHERE id = ?")
      .run(params.data.id);

    if (deleted.changes === 0) {
      return reply.code(404).send({ message: "프로세스를 찾을 수 없습니다." });
    }

    return reply.code(204).send();
  });

  app.post("/api/processes/bulk-delete", async (request, reply) => {
    const result = bulkDeleteSchema.safeParse(request.body);

    if (!result.success) {
      return reply.code(400).send({ message: "삭제할 프로세스를 선택해 주세요." });
    }

    const uniqueIds = [...new Set(result.data.ids)];
    const placeholders = uniqueIds.map(() => "?").join(",");
    const deleted = database
      .prepare(`DELETE FROM processes WHERE id IN (${placeholders})`)
      .run(...uniqueIds);

    return { deletedCount: deleted.changes };
  });

  app.put("/api/processes/reorder", async (request, reply) => {
    const result = reorderSchema.safeParse(request.body);

    if (
      !result.success ||
      new Set(result.data?.orderedIds).size !== result.data?.orderedIds.length
    ) {
      return reply.code(400).send({ message: "정렬 정보가 올바르지 않습니다." });
    }

    const placeholders = result.data.orderedIds.map(() => "?").join(",");
    const rows = database
      .prepare(`SELECT id, is_favorite FROM processes WHERE id IN (${placeholders})`)
      .all(...result.data.orderedIds) as Array<{ id: number; is_favorite: number }>;

    if (
      rows.length !== result.data.orderedIds.length ||
      new Set(rows.map((row) => row.is_favorite)).size !== 1
    ) {
      return reply
        .code(400)
        .send({ message: "같은 즐겨찾기 그룹 안에서만 정렬할 수 있습니다." });
    }

    const updateOrder = database.prepare(
      "UPDATE processes SET sort_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    );
    const reorder = database.transaction((ids: number[]) => {
      ids.forEach((id, index) => updateOrder.run(index, id));
    });
    reorder(result.data.orderedIds);

    return { orderedIds: result.data.orderedIds };
  });
}
