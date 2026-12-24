CREATE TABLE "contact" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mailbox_id" uuid,
	"user_id" uuid,
	"name" text NOT NULL,
	"address" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contact_mailboxId_address_unique" UNIQUE("mailbox_id","address"),
	CONSTRAINT "contact_userId_address_unique" UNIQUE("user_id","address"),
	CONSTRAINT "contact_one_owner" CHECK (num_nonnulls("contact"."mailbox_id", "contact"."user_id") = 1)
);
--> statement-breakpoint
CREATE TABLE "remembered_address" (
	"mailbox_id" uuid NOT NULL,
	"address" text NOT NULL,
	"name" text NOT NULL,
	"times_used" integer DEFAULT 1 NOT NULL,
	"last_used_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "remembered_address_mailbox_id_address_pk" PRIMARY KEY("mailbox_id","address")
);
--> statement-breakpoint
ALTER TABLE "contact" ADD CONSTRAINT "contact_mailbox_id_mailbox_id_fk" FOREIGN KEY ("mailbox_id") REFERENCES "public"."mailbox"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact" ADD CONSTRAINT "contact_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "remembered_address" ADD CONSTRAINT "remembered_address_mailbox_id_mailbox_id_fk" FOREIGN KEY ("mailbox_id") REFERENCES "public"."mailbox"("id") ON DELETE cascade ON UPDATE no action;