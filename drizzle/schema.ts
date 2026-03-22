import { 
  pgTable, 
  uuid, 
  text, 
  integer, 
  timestamp, 
  boolean, 
  real,
  index,
  unique
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clerkId: text("clerk_id").notNull().unique(),
    email: text("email"),
    githubToken: text("github_token"),
    plan: text("plan").default("free").notNull(),
    monthlyUsage: integer("monthly_usage").default(0).notNull(),
    usageResetAt: timestamp("usage_reset_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("clerk_id_idx").on(table.clerkId),
  ]
);

export const analyses = pgTable(
  "analyses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    prUrl: text("pr_url").notNull(),
    repo: text("repo").notNull(),
    title: text("title").notNull(),
    score: integer("score").notNull(),
    label: text("label").notNull(), // low, medium, high
    filesChanged: integer("files_changed").notNull(),
    additions: integer("additions").notNull(),
    deletions: integer("deletions").notNull(),
    commits: integer("commits").notNull(),
    reviewMinutes: integer("review_minutes").notNull(),
    criticalPathHit: boolean("critical_path_hit").notNull(),
    touchedCriticalPaths: text("touched_critical_paths").array(),
    splitSuggestions: text("split_suggestions").array(),
    
    // Filled in later by cron job
    mergedAt: timestamp("merged_at"),
    reviewComments: integer("review_comments"),
    timeToMergeHours: real("time_to_merge_hours"),
    
    userId: uuid("user_id").references(() => users.id),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("user_id_idx").on(table.userId),
    index("repo_idx").on(table.repo),
    index("created_at_idx").on(table.createdAt),
  ]
);

export const repoConfigs = pgTable(
  "repo_configs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    repo: text("repo").notNull(),
    userId: uuid("user_id").references(() => users.id).notNull(),
    criticalPaths: text("critical_paths").array(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    unique("repo_user_unique").on(table.repo, table.userId)
  ]
);
