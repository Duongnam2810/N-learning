import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Tên đăng nhập tối thiểu 3 ký tự")
  .max(32, "Tên đăng nhập tối đa 32 ký tự")
  .regex(/^[a-zA-Z0-9._-]+$/, "Tên đăng nhập chỉ gồm chữ không dấu, số và dấu . _ -");

export const registerSchema = z.object({
  username: usernameSchema,
  full_name: z.string().trim().min(2, "Vui lòng nhập họ và tên").max(80),
  grade_level: z.coerce.number().int().min(6).max(9),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(64),
  confirm_password: z.string(),
  contact_email: z
    .string()
    .trim()
    .email("Email liên hệ không hợp lệ")
    .optional()
    .or(z.literal("")),
  join_code: z.string().trim().max(24).optional().or(z.literal("")),
}).refine((data) => data.password === data.confirm_password, {
  message: "Mật khẩu xác nhận chưa khớp",
  path: ["confirm_password"],
});

export const choiceSchema = z.object({
  id: z.string().min(1),
  html: z.string().min(1),
});

export const pairItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
});

export const questionPayloadSchema = z.discriminatedUnion("question_type", [
  z.object({
    question_type: z.literal("single_choice"),
    options_json: z.object({
      choices: z.array(choiceSchema).min(2),
    }),
    answer_key_json: z.object({
      correct_id: z.string().min(1),
    }),
  }),
  z.object({
    question_type: z.literal("multi_choice"),
    options_json: z.object({
      choices: z.array(choiceSchema).min(2),
    }),
    answer_key_json: z.object({
      correct_ids: z.array(z.string().min(1)).min(1),
    }),
  }),
  z.object({
    question_type: z.literal("true_false_group"),
    options_json: z.object({
      statements: z.array(choiceSchema).length(4),
    }),
    answer_key_json: z.object({
      answers: z.record(z.string(), z.boolean()),
    }),
  }),
  z.object({
    question_type: z.literal("short_answer"),
    options_json: z.object({
      placeholder: z.string().optional(),
      case_sensitive: z.boolean().default(false),
      trim_whitespace: z.boolean().default(true),
    }),
    answer_key_json: z.object({
      accepted_values: z.array(z.string().min(1)).min(1),
    }),
  }),
  z.object({
    question_type: z.literal("drag_match"),
    options_json: z.object({
      left_items: z.array(pairItemSchema).min(2),
      right_items: z.array(pairItemSchema).min(2),
    }),
    answer_key_json: z.object({
      pairs: z.record(z.string(), z.string()),
    }),
  }),
  z.object({
    question_type: z.literal("drag_order"),
    options_json: z.object({
      display_style: z.enum(["steps", "code_lines"]).default("steps"),
      items: z.array(pairItemSchema).min(2),
    }),
    answer_key_json: z.object({
      ordered_ids: z.array(z.string().min(1)).min(2),
    }),
  }),
  z.object({
    question_type: z.literal("fill_blank"),
    options_json: z.object({
      input_mode: z.enum(["type", "word_bank"]).default("type"),
      template: z.string().min(3),
      word_bank: z.array(z.string()).default([]),
      case_sensitive: z.boolean().default(false),
    }),
    answer_key_json: z.object({
      blanks: z.record(z.string(), z.array(z.string().min(1)).min(1)),
    }),
  }),
  z.object({
    question_type: z.literal("python_practice"),
    options_json: z.object({
      mode: z.enum(["standard", "turtle"]).default("standard"),
      starter_code: z.string().default(""),
      time_limit_ms: z.coerce.number().int().min(500).max(10000).default(3000),
      checker_mode: z.enum(["trimmed_lines", "exact"]).default("trimmed_lines"),
      allow_solution_after_pass: z.boolean().default(true),
      visible_tests: z
        .array(
          z.object({
            id: z.string().min(1),
            stdin: z.string().default(""),
            expected_output: z.string(),
            note: z.string().optional(),
          }),
        )
        .min(1, "Cần ít nhất 1 test case mẫu hiển thị"),
    }),
    answer_key_json: z.object({
      reference_solution: z.string().min(1, "Vui lòng nhập lời giải mẫu Python"),
      hidden_tests: z
        .array(
          z.object({
            id: z.string().min(1),
            stdin: z.string().default(""),
            expected_output: z.string(),
          }),
        )
        .default([]),
    }),
  }),
]);

export const courseCreateSchema = z.object({
  category_id: z.string().uuid(),
  title: z.string().trim().min(3, "Tên khóa học tối thiểu 3 ký tự").max(160),
  slug: z.string().trim().min(2).max(120).optional(),
  subtitle: z.string().trim().max(240).optional().or(z.literal("")),
  description_html: z.string().optional().or(z.literal("")),
  grade_level: z.coerce.number().int().min(6).max(9).nullable().optional(),
  level: z.enum(["basic", "intermediate", "advanced"]).default("basic"),
  track_tag: z.string().trim().max(64).optional().or(z.literal("")),
  estimated_hours: z.coerce.number().min(0.5).max(200).default(4),
  cert_min_lesson_percent: z.coerce.number().int().min(0).max(100).default(80),
  cert_min_test_percent: z.coerce.number().int().min(0).max(100).default(80),
  is_published: z.boolean().default(false),
});
