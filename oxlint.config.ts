// tsgolint types this file with default compiler options, which load no @types packages.
/// <reference types="node" />
import { defineOxlintConfig } from '@wesley/quality/oxlint';

export default defineOxlintConfig({ tsconfigRootDir: import.meta.dirname });
