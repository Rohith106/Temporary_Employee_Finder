// Centralized reusable job query filter helpers
// These helpers encapsulate commonly combined WHERE clause logic for Job queries
// so that recruiter/applicant/admin endpoints use uniform definitions.
//
// Usage: import { buildActiveJobFilter, buildSearchFilters } from '../utils/filters/jobFilters';
// Then spread into a Sequelize findAll/findAndCountAll call: where: { ...buildActiveJobFilter(), ...buildSearchFilters({ q, location }) }

const { Op } = require('sequelize');

/**
 * Active job means:
 *  - isActive flag (if present) is not false (treat null/undefined as active legacy)
 *  - AND (no applicationDeadline OR applicationDeadline is in the future)
 */
function buildActiveJobFilter(now = new Date()) {
  return {
    [Op.and]: [
      { [Op.or]: [{ isActive: { [Op.is]: null } }, { isActive: true }] },
      { [Op.or]: [
        { applicationDeadline: { [Op.is]: null } },
        { applicationDeadline: { [Op.gt]: now } }
      ] }
    ]
  };
}

/**
 * Build simple text/location filter portions.
 * Supports searching across title, companyName, location, and (comma/space delimited) skills field.
 * If q has multiple words, all words must appear in at least one of the searchable fields (AND across words, OR across fields per word).
 */
function buildSearchFilters({ q, location }) {
  const where = {};
  const clauses = [];

  if (q) {
    const words = q
      .split(/\s+/)
      .map(w => w.trim())
      .filter(Boolean);

    if (words.length) {
      // For each word build OR across fields; then AND all words.
      const wordAndGroups = words.map(word => ({
        [Op.or]: [
          { title: { [Op.like]: `%${word}%` } },
          { companyName: { [Op.like]: `%${word}%` } },
          { location: { [Op.like]: `%${word}%` } },
          { skills: { [Op.like]: `%${word}%` } }
        ]
      }));
      clauses.push({ [Op.and]: wordAndGroups });
    }
  }

  if (location) {
    clauses.push({ location: { [Op.like]: `%${location}%` } });
  }

  if (clauses.length) {
    where[Op.and] = clauses;
  }

  return where;
}

/**
 * Combine active + search filters in a single helper for convenience.
 */
function buildStandardJobFilters(params = {}, now = new Date(), { includeExpired = false } = {}) {
  const parts = [];
  if (!includeExpired) {
    parts.push(...buildActiveJobFilter(now)[Op.and]);
  }
  const search = buildSearchFilters(params);
  if (search[Op.and]) parts.push(...search[Op.and]);
  if (!parts.length) return {};
  return { [Op.and]: parts };
}

module.exports = {
  buildActiveJobFilter,
  buildSearchFilters,
  buildStandardJobFilters
};
