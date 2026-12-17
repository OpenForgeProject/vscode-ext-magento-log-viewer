/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

export { getCacheConfig } from "./cache/config";
export {
  getCachedFileContent,
  getCachedFileContentAsync,
  clearFileContentCache,
  invalidateFileContentCache,
} from "./cache/fileContent";
export { getCacheStatistics, optimizeCacheSize } from "./cache/statistics";
export { getLineCount, invalidateLineCount } from "./cache/lineCount";
export { countLogEntriesAsync, invalidateLogEntryCount } from "./cache/logEntries";
export { getReportContent, invalidateReportCache } from "./cache/reports";

import { invalidateFileContentCache } from "./cache/fileContent";
import { invalidateLineCount } from "./cache/lineCount";
import { invalidateLogEntryCount } from "./cache/logEntries";
import { invalidateReportCache } from "./cache/reports";

export function invalidateFileCache(filePath: string): void {
  invalidateChangedFileCache(filePath);
  invalidateLogEntryCount(filePath);
}

/**
 * Drops the caches of a file whose content changed. The entry count stays,
 * because it validates itself against the file and can then continue after
 * the bytes it has already counted.
 */
export function invalidateChangedFileCache(filePath: string): void {
  invalidateFileContentCache(filePath);
  invalidateLineCount(filePath);
  invalidateReportCache(filePath);
}
