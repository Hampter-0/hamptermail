import type {
  Account,
  ChangePreferencesInput,
  Contact,
  ConversationMessage,
  Domain,
  InboxPage,
  MailFilters,
  Mailbox,
  ManagedUser,
  Message,
  MoveTarget,
  OutgoingMessage,
  Role,
  ScheduledMessage,
  ServerAccounts,
  SessionUser,
  Suggestion,
  Template,
} from "@hamptermail/shared";

// Everything the fake API knows. Tests change it to set the scene, and look at it afterwards.
export interface FakeApiState {
  setupRequired: boolean;
  signedIn: boolean;
  twoFactorEnabled: boolean;
  twoFactorMethod: Account["twoFactorMethod"];
  canEmail: boolean;
  codesSent: number;
  user: Partial<SessionUser>;
  passkeys: { id: string; name: string; createdAt: string }[];
  role: Role;
  users: ManagedUser[];
  domains: Domain[];
  mailboxes: Mailbox[];
  serverAccounts: ServerAccounts;
  messages: Message[];
  // What the other mailboxes have.
  otherInboxes: Omit<InboxPage, "hasMore">;
  // Only a search in all folders finds these.
  elsewhere: (Message & { folder: string })[];
  // The others in the conversation of whatever you open.
  conversation: ConversationMessage[];
  // What was moved out of the folder, and where to.
  moved: Message[];
  canDelete: boolean;
  canSend: boolean;
  canManageFolders: boolean;
  canManageSettings: boolean;
  signature: string;
  templates: Template[];
  // The ones people made themselves.
  folders: string[];
  preferences: ChangePreferencesInput;
  filters?: MailFilters;
  preferenceProblem?: boolean;
  filterProblem?: string;
  contacts: Contact[];
  suggestions: Suggestion[];
  sent: OutgoingMessage[];
  drafts: OutgoingMessage[];
  removedDraft?: string;
  sendProblem?: string;
  // Keeps a message waiting until someone takes it back.
  holdsMail?: boolean;
  held?: unknown;
  scheduled: ScheduledMessage[];
  takeBack?: () => void;
  lastTarget?: MoveTarget;
  newerVersion?: string;
  mailProblem?: string;
  requests: { route: string; body: unknown }[];
}
