CREATE TABLE "chat_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"source" text DEFAULT 'user' NOT NULL,
	"kb_entry_id" integer,
	"is_edited" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feedback_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_name" text NOT NULL,
	"phone" text NOT NULL,
	"car_model" text NOT NULL,
	"service_title" text NOT NULL,
	"preferred_time" text NOT NULL,
	"comment" text DEFAULT '' NOT NULL,
	"origin" text DEFAULT 'web' NOT NULL,
	"status" text DEFAULT 'new' NOT NULL,
	"telegram_sent" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "knowledge_base" (
	"id" serial PRIMARY KEY NOT NULL,
	"question" text NOT NULL,
	"normalized_question" text NOT NULL,
	"answer" text NOT NULL,
	"source" text DEFAULT 'admin' NOT NULL,
	"hits" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "services" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"price_uzs" integer NOT NULL,
	"duration_minutes" integer DEFAULT 45 NOT NULL,
	"warranty_months" integer DEFAULT 6 NOT NULL,
	"popular_models" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"brand_name" text DEFAULT 'USTA AUTO' NOT NULL,
	"hero_title" text NOT NULL,
	"hero_subtitle" text NOT NULL,
	"phone" text NOT NULL,
	"address" text NOT NULL,
	"work_hours" text NOT NULL,
	"free_bays" integer DEFAULT 3 NOT NULL,
	"total_bays" integer DEFAULT 6 NOT NULL,
	"promo_banner" text DEFAULT '' NOT NULL,
	"ai_provider" text DEFAULT 'gemini' NOT NULL,
	"telegram_bot_username" text DEFAULT 'usta_auto_javdat_bot' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
