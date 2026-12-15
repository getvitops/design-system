/** A Turnstile widget as the list endpoint returns it. The list never carries the secret. */
export interface WidgetSummary {
  sitekey: string;
  name: string;
  domains: string[];
  mode: string;
}

/** What the config asks for. */
export interface TurnstileSetup {
  /** Widget display name (not unique in Cloudflare). */
  name: string;
  /** Hostnames to protect; the widget also covers their subdomains. */
  domains: string[];
  /** `site.security.turnstile.siteKey`, when already set. */
  siteKey?: string | undefined;
  /** `--rotate-secret`: rotate an existing widget's secret and write it to every site worker. */
  rotate?: boolean | undefined;
}

/** What the executor observed. */
export interface TurnstileState {
  /** Undefined when no account could be resolved. */
  accountId?: string | undefined;
  widgets: WidgetSummary[];
  /**
   * Why the account could not be read (a rejected or stale token), when it could not. The plan
   * then reports that instead of guessing, so a dry run with a bad token says so rather than
   * proposing a widget that may already exist.
   */
  unreadable?: string | undefined;
}
