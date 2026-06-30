import https from "node:https";
import db from "../../../../db/db.config.js";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash-lite";

export const getRecentConversationRows = async (limit = 5) => {
  const normalizedLimit = Number.parseInt(limit, 10);
  const safeLimit =
    Number.isNaN(normalizedLimit) || normalizedLimit <= 0
      ? 20
      : normalizedLimit;
  const [rows] = await db.execute(
    `SELECT id, role, content, created_at FROM conversations ORDER BY id DESC LIMIT ${safeLimit}`,
  );
  return rows.reverse();
};

const callGemini = async (contents) => {
  const body = JSON.stringify({
    contents,
    generationConfig: {
      maxOutputTokens: 1024,
    },
  });

  const path = `/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
    process.env.GEMINI_API_KEY,
  )}`;

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: "generativelanguage.googleapis.com",
        path,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
        },
      },
      (res) => {
        let responseBody = "";

        res.on("data", (chunk) => {
          responseBody += chunk;
        });

        res.on("end", () => {
          let parsed;
          try {
            parsed = JSON.parse(responseBody);
          } catch {
            const error = new Error("Gemini returned an invalid JSON response");
            error.status = 502;
            reject(error);
            return;
          }

          if (res.statusCode < 200 || res.statusCode >= 300) {
            const error = new Error(
              parsed.error?.message || "Gemini request failed",
            );
            error.status = res.statusCode;
            reject(error);
            return;
          }

          resolve(parsed);
        });
      },
    );

    req.on("error", (error) => {
      error.status = 502;
      reject(error);
    });

    req.write(body);
    req.end();
  });
};

const generateAssistantAnswer = async ({ historyRows, question }) => {
  const contents = [
    ...historyRows.map((row) => ({
      role: row.role === "assistant" ? "model" : "user",
      parts: [{ text: row.content }],
    })),
    {
      role: "user",
      parts: [{ text: question }],
    },
  ];

  const result = await callGemini(contents);
  const text = result.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    const error = new Error("Gemini returned an empty response");
    error.status = 502;
    throw error;
  }

  return {
    text,
    totalTokens: result.usageMetadata?.totalTokenCount || 0,
  };
};

const getMessageById = async (messageId) => {
  const [rows] = await db.execute(
    "SELECT id, role, content,token_count, created_at FROM conversations WHERE id = ? LIMIT 1",
    [messageId],
  );
  if (!rows[0]) return null;
  return {
    id: rows[0].id,
    role: rows[0].role,
    content: rows[0].content,
    tokenCount: Number(rows[0].token_count || 0),
    createdAt: rows[0].created_at,
  };
};

export async function createConversationService(question) {
  try {
    if (!question.trim()) {
      const error = new Error("Question is required");
      error.status = 400;
      throw error;
    }

    // get recent conversations
    const historyRows = await getRecentConversationRows(5);

    // insert new conversation with question
    const [result] = await db.execute(
      "INSERT INTO conversations (content, role) VALUES (?, 'user')",
      [question],
    );

    const { text, totalTokens } = await generateAssistantAnswer({
      historyRows,
      question,
    });

    // insert assistant's answer
    const [createAssistantMessageResult] = await db.execute(
      "INSERT INTO conversations ( role,content, token_count) VALUES (?, ?, ?)",
      ["assistant", text, totalTokens],
    );

    const userConversation = await getMessageById(result.insertId);
    const assistantConversation = await getMessageById(
      createAssistantMessageResult.insertId,
    );

    return {
      userConversation,
      assistantConversation,
    };
  } catch (error) {
    throw error;
  }
}
