import { compareConfigurations } from './diffEngine.js';
import { classifyFindings } from '../risk/classifier.js';

/**
 * Run deterministic comparison followed by rule-based risk classification.
 */
export function analyzeDrift(desiredConfig, observedConfig, customRules) {
  const rawDiff = compareConfigurations(desiredConfig, observedConfig);
  return classifyFindings(rawDiff, customRules);
}

export { compareConfigurations, classifyFindings };
