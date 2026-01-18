import { eq, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, contactSubmissions, InsertContactSubmission, adminCredentials, InsertAdminCredentials, websiteContent, InsertWebsiteContent, WebsiteContent } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function createContactSubmission(submission: InsertContactSubmission) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create contact submission: database not available");
    throw new Error("Database not available");
  }

  try {
    const result = await db.insert(contactSubmissions).values(submission);
    return result;
  } catch (error) {
    console.error("[Database] Failed to create contact submission:", error);
    throw error;
  }
}

export async function getAllContactSubmissions() {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get contact submissions: database not available");
    return [];
  }

  try {
    const result = await db
      .select()
      .from(contactSubmissions)
      .orderBy(desc(contactSubmissions.createdAt));
    return result;
  } catch (error) {
    console.error("[Database] Failed to get contact submissions:", error);
    throw error;
  }
}

export async function getAdminCredentials() {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get admin credentials: database not available");
    return null;
  }

  try {
    const result = await db.select().from(adminCredentials).limit(1);
    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[Database] Failed to get admin credentials:", error);
    throw error;
  }
}

export async function setAdminPassword(password: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot set admin password: database not available");
    throw new Error("Database not available");
  }

  try {
    const existing = await getAdminCredentials();
    if (existing) {
      await db
        .update(adminCredentials)
        .set({ password })
        .where(eq(adminCredentials.id, existing.id));
    } else {
      await db.insert(adminCredentials).values({ password });
    }
  } catch (error) {
    console.error("[Database] Failed to set admin password:", error);
    throw error;
  }
}

// Website Content Management Functions
export async function getWebsiteContent(section: string): Promise<WebsiteContent | null> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get website content: database not available");
    return null;
  }

  try {
    const result = await db
      .select()
      .from(websiteContent)
      .where(eq(websiteContent.section, section))
      .limit(1);
    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[Database] Failed to get website content:", error);
    throw error;
  }
}

export async function getAllWebsiteContent(): Promise<WebsiteContent[]> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get website content: database not available");
    return [];
  }

  try {
    const result = await db.select().from(websiteContent);
    return result;
  } catch (error) {
    console.error("[Database] Failed to get all website content:", error);
    throw error;
  }
}

export async function updateWebsiteContent(section: string, data: Partial<InsertWebsiteContent>) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot update website content: database not available");
    throw new Error("Database not available");
  }

  try {
    const existing = await getWebsiteContent(section);
    if (existing) {
      await db
        .update(websiteContent)
        .set(data)
        .where(eq(websiteContent.section, section));
    } else {
      await db.insert(websiteContent).values({ section, ...data });
    }
  } catch (error) {
    console.error("[Database] Failed to update website content:", error);
    throw error;
  }
}
