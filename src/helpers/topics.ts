/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

// Precompiled fallback patterns for topic grouping.
// This is a performance-sensitive path: each log entry is tested against these patterns.
const fallbackPatterns = [
  { pattern: /\b(?:database|mysql|mariadb|sql|transactions?)/i, topic: "Database" },
  { pattern: /\b(?:cache|redis|varnish)/i, topic: "Cache" },
  { pattern: /\bsessions?\b/i, topic: "Session" },
  { pattern: /\bpayments?\b/i, topic: "Payment" },
  { pattern: /\bcheckout/i, topic: "Checkout" },
  { pattern: /\bcatalog/i, topic: "Catalog" },
  { pattern: /\bcustomers?\b/i, topic: "Customer" },
  { pattern: /\borders?\b/i, topic: "Order" },
  { pattern: /\b(?:shipping|shipments?)\b/i, topic: "Shipping" },
  { pattern: /\btax(?:es)?\b/i, topic: "Tax" },
  { pattern: /\binventory/i, topic: "Inventory" },
  { pattern: /\bindexers?\b/i, topic: "Indexer" },
  { pattern: /\bcron/i, topic: "Cron" },
  { pattern: /\b(?:emails?|newsletters?)\b/i, topic: "Email" },
  { pattern: /\b(?:search|algolia|elasticsearch|opensearch)/i, topic: "Search" },
  { pattern: /\b(?:api|graphql|rest|soap)\b/i, topic: "API" },
  { pattern: /\badmin/i, topic: "Admin" },
  { pattern: /\b(?:frontend|backend)/i, topic: "Frontend/Backend" },
  {
    pattern: /\b(?:themes?|layouts?|templates?|blocks?|widgets?)\b/i,
    topic: "Theme/Layout",
  },
  {
    pattern: /\b(?:modules?|plugins?|observers?|events?)\b/i,
    topic: "Module/Plugin",
  },
  { pattern: /\b(?:urls?|rewrites?)\b/i, topic: "URL" },
  { pattern: /\b(?:media|images?|uploads?|uploaded|uploading)\b/i, topic: "Media" },
  { pattern: /\b(?:imports?|exports?)\b/i, topic: "Import/Export" },
  { pattern: /\b(?:translations?|locales?)\b/i, topic: "Translation" },
  { pattern: /\b(?:stores?|websites?|scopes?)\b/i, topic: "Store" },
  { pattern: /\bconfig/i, topic: "Configuration" },
  { pattern: /\b(?:memory|timeout|performance)/i, topic: "Performance" },
  {
    pattern:
      /\b(?:security|authentication|authorization|permissions?|access|login|logout)/i,
    topic: "Security",
  },
];

const MAX_EXPLICIT_TOPIC_LENGTH = 60;
const explicitTopicPattern = new RegExp(
  `^([^:{}\\[\\]()]{1,${MAX_EXPLICIT_TOPIC_LENGTH}}):(?!//)`,
);

/**
 * Assigns a topic to a log message.
 * First checks for an explicit "Topic:" prefix, then falls back to keyword matching
 * on the words of the message, which includes the parts of snake_case and CamelCase
 * identifiers such as sales_order_place_after or OrderRepository.
 * Prefixes that are JSON, an exception class with a code, or a URL scheme are not topics.
 */
export function assignTopic(message: string): string {
  const explicitTopic = explicitTopicPattern.exec(message)?.[1].trim();
  if (explicitTopic) {
    return explicitTopic;
  }

  const words = splitIdentifiers(message);
  for (const { pattern, topic } of fallbackPatterns) {
    if (pattern.test(words)) {
      return topic;
    }
  }

  return "Other";
}

function splitIdentifiers(message: string): string {
  return message.replace(/_/g, " ").replace(/([a-z0-9])([A-Z])/g, "$1 $2");
}
