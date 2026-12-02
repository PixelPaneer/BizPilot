import { query } from "express-validator";
import { validate } from "../middleware/validate.middleware.js";

const periods = ["today", "this_week", "this_month", "this_year"];

export const validateSummaryQuery = [
  query("period").optional().isIn(periods),
  validate,
];

export const validateActivityQuery = [
  query("limit").optional().isInt({ min: 1, max: 20 }).toInt(),
  query("period").optional().isIn(periods),
  query("before").optional().isUUID(),
  validate,
];
